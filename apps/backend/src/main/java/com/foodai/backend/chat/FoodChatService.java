package com.foodai.backend.chat;

import com.foodai.backend.entity.DiaryItem;
import com.foodai.backend.entity.DiaryMeal;
import com.foodai.backend.entity.FoodPortion;
import com.foodai.backend.entity.FoodVariant;
import com.foodai.backend.entity.UserGoal;
import com.foodai.backend.entity.UserProfile;
import com.foodai.backend.nutrition.dto.DailyNutritionDto;
import com.foodai.backend.nutrition.service.DailyNutritionService;
import com.foodai.backend.repository.DiaryItemRepository;
import com.foodai.backend.repository.DiaryMealRepository;
import com.foodai.backend.repository.FoodPortionRepository;
import com.foodai.backend.repository.FoodVariantRepository;
import com.foodai.backend.repository.UserGoalRepository;
import com.foodai.backend.repository.UserProfileRepository;
import com.foodai.backend.repository.UserSettingsRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.Normalizer;
import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Comparator;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class FoodChatService {
    private static final int MAX_MESSAGE_LENGTH = 500;

    private final int rateLimitPerMinute;
    private final ConcurrentHashMap<String, RateBucket> rateBuckets = new ConcurrentHashMap<>();
    private final DiaryMealRepository diaryMeals;
    private final DiaryItemRepository diaryItems;
    private final UserGoalRepository goals;
    private final UserProfileRepository profiles;
    private final UserSettingsRepository settings;
    private final FoodVariantRepository variants;
    private final FoodPortionRepository portions;
    private final DailyNutritionService dailyNutrition;
    private final Clock clock;

    @org.springframework.beans.factory.annotation.Autowired
    private com.foodai.backend.recommendation.HitlCatalogNextMealService suggestions;

    public FoodChatService(
            @Value("${gemini.api-key:}") String apiKey,
            @Value("${gemini.model:gemini-3.5-flash-lite}") String model,
            @Value("${gemini.chat.timeout-ms:10000}") int timeoutMs,
            @Value("${gemini.chat.rate-limit-per-minute:15}") int rateLimitPerMinute) {
        this(apiKey, model, timeoutMs, rateLimitPerMinute, null, null, null, null, null, null, null, null, Clock.systemUTC());
    }

    public FoodChatService(
            String apiKey,
            String model,
            int timeoutMs,
            int rateLimitPerMinute,
            DiaryMealRepository diaryMeals,
            DiaryItemRepository diaryItems,
            UserGoalRepository goals,
            UserSettingsRepository settings,
            FoodVariantRepository variants,
            FoodPortionRepository portions) {
        this(apiKey, model, timeoutMs, rateLimitPerMinute, diaryMeals, diaryItems, goals, null, settings, variants, portions, null, Clock.systemUTC());
    }

    @org.springframework.beans.factory.annotation.Autowired
    public FoodChatService(
            @Value("${gemini.api-key:}") String apiKey,
            @Value("${gemini.model:gemini-3.5-flash-lite}") String model,
            @Value("${gemini.chat.timeout-ms:10000}") int timeoutMs,
            @Value("${gemini.chat.rate-limit-per-minute:15}") int rateLimitPerMinute,
            DiaryMealRepository diaryMeals,
            DiaryItemRepository diaryItems,
            UserGoalRepository goals,
            UserProfileRepository profiles,
            UserSettingsRepository settings,
            FoodVariantRepository variants,
            FoodPortionRepository portions,
            DailyNutritionService dailyNutrition) {
        this(apiKey, model, timeoutMs, rateLimitPerMinute, diaryMeals, diaryItems, goals, profiles, settings, variants, portions, dailyNutrition, Clock.systemUTC());
    }

    FoodChatService(
            String apiKey,
            String model,
            int timeoutMs,
            int rateLimitPerMinute,
            DiaryMealRepository diaryMeals,
            DiaryItemRepository diaryItems,
            UserGoalRepository goals,
            UserSettingsRepository settings,
            FoodVariantRepository variants,
            FoodPortionRepository portions,
            Clock clock) {
        this(apiKey, model, timeoutMs, rateLimitPerMinute, diaryMeals, diaryItems, goals, null, settings, variants, portions, null, clock);
    }

    public FoodChatService(
            String apiKey,
            String model,
            int timeoutMs,
            int rateLimitPerMinute,
            DiaryMealRepository diaryMeals,
            DiaryItemRepository diaryItems,
            UserGoalRepository goals,
            UserProfileRepository profiles,
            UserSettingsRepository settings,
            FoodVariantRepository variants,
            FoodPortionRepository portions,
            DailyNutritionService dailyNutrition,
            Clock clock) {
        this.rateLimitPerMinute = rateLimitPerMinute;
        this.diaryMeals = diaryMeals;
        this.diaryItems = diaryItems;
        this.goals = goals;
        this.profiles = profiles;
        this.settings = settings;
        this.variants = variants;
        this.portions = portions;
        this.clock = clock == null ? Clock.systemUTC() : clock;
        this.dailyNutrition = dailyNutrition != null
                ? dailyNutrition
                : ((diaryMeals != null || goals != null || settings != null)
                        ? new DailyNutritionService(profiles, goals, diaryMeals, diaryItems, settings, this.clock)
                        : null);
    }

    public FoodChatResponse chat(String userKey, FoodChatRequest request) {
        return chatForUser(null, userKey, request);
    }

    public FoodChatResponse chatForUser(Long userId, String userKey, FoodChatRequest request) {
        if (!checkRateLimit(userKey)) {
            return FoodChatResponse.rateLimited();
        }
        String message = request == null ? null : request.message();
        if (message == null || message.isBlank()) {
            return new FoodChatResponse(false, "Vui lòng nhập nội dung câu hỏi.", List.of(), null, "FALLBACK");
        }
        if (message.length() > MAX_MESSAGE_LENGTH) {
            message = message.substring(0, MAX_MESSAGE_LENGTH);
        }

        // 1. Deterministic authenticated user-data queries (today, yesterday, specific/context date, macros, goals)
        FoodChatResponse localUserReply = tryDeterministicUserDataReply(
                userId,
                message,
                request == null ? null : request.contextDate());
        if (localUserReply != null) {
            return localUserReply;
        }

        // 1b. Deterministic catalog explanations (compare variants, explain VERIFIED/ESTIMATED/PENDING)
        FoodChatResponse catalogExplain = tryCatalogExplainOrCompare(message);
        if (catalogExplain != null) {
            return catalogExplain;
        }

        String intent = normalize(message);
        if (userId != null && (intent.contains("an gi") || intent.contains("goi y") || intent.contains("tang co"))) {
            if (suggestions == null) return new FoodChatResponse(true, "Chưa đủ dữ liệu gợi ý món. FoodAI không thay thế tư vấn y tế.",
                    List.of(), null, "FOODAI_LOCAL_DATA");
            var rec = suggestions.recommendEatOut(userId,
                    new com.foodai.backend.recommendation.EatOutRecommendationContract.Request(
                            null, null, null, 0, 3, parseIsoLocalDate(request.contextDate())));
            var names = rec.recommendations().stream().map(d -> d.variantNameVi()).toList();
            var lines = rec.recommendations().stream().map(d -> d.variantNameVi() + " (" +
                    d.portionGrams() + " g, " + d.caloriesKcal() + " kcal, " + d.dataQualityLabelVi() + ")").toList();
            String reply = lines.isEmpty() ? "Chưa có lựa chọn phù hợp." : "Gợi ý theo dữ liệu ngày " +
                    rec.context().effectiveDate() + " từ danh mục FoodAI. " + String.join(". ",lines) + ".";
            return new FoodChatResponse(true, reply + " Kiểm tra thành phần với nơi bán. Gợi ý không thay thế tư vấn y tế.",
                    names, null, "FOODAI_LOCAL_DATA");
        }
        return new FoodChatResponse(false,
                "Mình có thể tra nhật ký, mục tiêu, so sánh biến thể và gợi ý món theo dữ liệu FoodAI.",
                List.of(), null, "FALLBACK");
    }

    private FoodChatResponse tryDeterministicUserDataReply(Long userId, String message, String contextDateRaw) {
        if (userId == null || dailyNutrition == null || diaryMeals == null || diaryItems == null) return null;
        String norm = normalize(message);

        ZoneId zone = dailyNutrition.resolveUserZone(userId);
        LocalDate today = LocalDate.now(clock.withZone(zone));
        boolean explicitToday = norm.contains("hom nay");
        LocalDate parsedDate = explicitToday ? null : parseRequestedDate(norm, today);
        boolean mentionsExplicitDate = parsedDate != null;
        LocalDate screenContextDate = parseIsoLocalDate(contextDateRaw);

        LocalDate targetDate;
        boolean usedScreenContextDate = false;
        if (explicitToday) {
            targetDate = today;
        } else if (parsedDate != null) {
            targetDate = parsedDate;
        } else if (screenContextDate != null && !screenContextDate.equals(today)) {
            targetDate = screenContextDate;
            usedScreenContextDate = true;
        } else {
            targetDate = today;
        }

        boolean hasPersonalScope = mentionsExplicitDate
                || explicitToday
                || norm.contains("hom qua")
                || norm.contains("nhat ky")
                || norm.contains("da an")
                || norm.contains("da nap")
                || (usedScreenContextDate && (norm.contains("toi") || norm.contains("cua toi")));
        boolean asksDiary = hasPersonalScope
                && (norm.contains("an gi") || norm.contains("da an") || norm.contains("nhung gi") || norm.contains("nhat ky")
                    || norm.contains("calo") || norm.contains("macro") || norm.contains("protein") || norm.contains("carb")
                    || norm.contains("chat beo") || norm.contains("dam") || norm.contains("tinh bot") || norm.contains("nap"));
        boolean asksBmrOrTdee = norm.contains("tdee") || norm.contains("bmr");
        boolean asksGoal = norm.contains("muc tieu") || norm.contains("con lai") || asksBmrOrTdee;
        if (!asksDiary && !asksGoal) return null;

        DailyNutritionDto summary = dailyNutrition.summarize(userId, targetDate);
        List<DiaryMeal> meals = diaryMeals.findByUserIdAndLocalMealDateBetweenOrderByEatenAtUtcDesc(userId, targetDate, targetDate);
        List<Long> mealIds = meals.stream().map(DiaryMeal::getId).toList();
        List<DiaryItem> items = mealIds.isEmpty() ? List.of() : diaryItems.findByMealIdInOrderByIdAsc(mealIds);

        List<String> eatenNames = new ArrayList<>();
        for (DiaryItem it : items) {
            String name = it.getFoodNameSnapshot() != null
                    ? it.getFoodNameSnapshot()
                    : (it.getFood() != null ? it.getFood().getNameVi() : "Món ăn");
            eatenNames.add(name);
        }

        String dayLabel = targetDate.equals(today)
                ? "Hôm nay (" + targetDate + ")"
                : targetDate.equals(today.minusDays(1))
                        ? "Hôm qua (" + targetDate + ")"
                        : usedScreenContextDate
                                ? "Ngày đang chọn (" + targetDate + ")"
                                : "Ngày " + targetDate;

        StringBuilder sb = new StringBuilder();
        String completeness = summary.diaryCompleteness();
        int unknownCount = summary.unknownNutritionItemCount();

        if (asksDiary) {
            if (summary.recordedItemCount() == 0) {
                sb.append(String.format("%s bạn chưa ghi nhận món ăn nào trong nhật ký.", dayLabel));
            } else {
                sb.append(String.format("%s bạn đã ghi nhận %d món: %s. ",
                        dayLabel, summary.recordedItemCount(), String.join(", ", eatenNames)));
                if ("UNKNOWN".equals(completeness)) {
                    sb.append("Chưa tính được tổng dinh dưỡng vì tất cả món đã ghi đều chưa rõ dinh dưỡng (PENDING, không tự gán bằng 0). ");
                } else {
                    String prefix = "PARTIAL".equals(completeness)
                            ? "Phần đã biết (chưa đầy đủ do có " + unknownCount + " món chưa rõ dinh dưỡng): "
                            : "Tổng đã nạp: ";
                    String kcalPart = summary.consumedCaloriesKcal() != null
                            ? summary.consumedCaloriesKcal().setScale(2, RoundingMode.HALF_UP) + " kcal"
                            : "chưa rõ kcal (PENDING)";
                    DailyNutritionDto.MacroTotals cm = summary.consumedMacrosG();
                    String pPart = (cm != null && cm.protein() != null) ? fmtExactChatKcal(cm.protein()) + " g" : "chưa rõ";
                    String cPart = (cm != null && cm.carbs() != null) ? fmtExactChatKcal(cm.carbs()) + " g" : "chưa rõ";
                    String fPart = (cm != null && cm.fat() != null) ? fmtExactChatKcal(cm.fat()) + " g" : "chưa rõ";
                    sb.append(String.format("%s%s (Đạm %s, Tinh bột %s, Chất béo %s). ",
                            prefix, kcalPart, pPart, cPart, fPart));
                }
            }
        }

        if (summary.goalConfigured()) {
            String tgtFmt = fmtExactChatKcal(summary.targetDailyCaloriesKcal());
            String goalHeader = usedScreenContextDate
                    ? String.format("Mục tiêu áp dụng cho ngày đang chọn %s (%s): %s kcal/ngày; ", targetDate, summary.goalType(), tgtFmt)
                    : String.format("Mục tiêu hiện tại (%s): %s kcal/ngày; ", summary.goalType(), tgtFmt);
            if ("UNKNOWN".equals(completeness) || (summary.recordedItemCount() > 0 && summary.consumedCaloriesKcal() == null)) {
                sb.append(goalHeader)
                        .append("chưa tính được năng lượng còn lại vì các món đã ghi chưa rõ dinh dưỡng (PENDING).");
            } else if ("TARGET_EXCEEDED".equals(summary.calorieBudgetState())) {
                sb.append(goalHeader)
                        .append(String.format("đã nạp %s kcal, đã vượt mục tiêu %s kcal (ưu tiên bữa nhẹ cân đối, giàu đạm và rau xanh; không nên bỏ bữa).",
                                fmtExactChatKcal(summary.consumedCaloriesKcal()),
                                fmtExactChatKcal(summary.exceededCaloriesKcal())));
            } else {
                String consumedClause = !asksDiary && summary.consumedCaloriesKcal() != null
                        ? String.format("đã nạp %s kcal (%s), ", fmtExactChatKcal(summary.consumedCaloriesKcal()), dayLabel.toLowerCase(Locale.ROOT))
                        : "";
                String partialClause = "PARTIAL".equals(completeness)
                        ? " (tính trên phần dữ liệu đã biết do có " + unknownCount + " món chưa rõ dinh dưỡng)."
                        : ".";
                sb.append(goalHeader)
                        .append(consumedClause)
                        .append("còn lại ")
                        .append(fmtExactChatKcal(summary.remainingCaloriesKcal()))
                        .append(" kcal")
                        .append(partialClause);
            }
            if (asksBmrOrTdee && goals != null) {
                UserGoal activeGoal = goals.findFirstByUser_IdAndEffectiveToIsNullOrderByEffectiveFromDesc(userId).orElse(null);
                if (activeGoal != null && (activeGoal.getEstimatedBmrKcal() != null || activeGoal.getEstimatedTdeeKcal() != null)) {
                    sb.append(String.format(" Chỉ số Mifflin-St Jeor: BMR %s kcal/ngày, TDEE %s kcal/ngày.",
                            fmtExactChatKcal(activeGoal.getEstimatedBmrKcal()),
                            fmtExactChatKcal(activeGoal.getEstimatedTdeeKcal())));
                }
            }
        } else if (asksGoal) {
            UserProfile profile = profiles != null ? profiles.findById(userId).orElse(null) : null;
            if (DailyNutritionService.isMinor(profile)) {
                sb.append("Hồ sơ dưới 18 tuổi không áp dụng mục tiêu thâm hụt calo của người trưởng thành (Mifflin-St Jeor); FoodAI ưu tiên bữa ăn đa dạng, đủ dưỡng chất phát triển.");
            } else {
                sb.append("Bạn chưa thiết lập mục tiêu dinh dưỡng. Hãy vào mục Hồ sơ / Mục tiêu để cấu hình.");
            }
        }

        // Return null for estimatedCalories (per-serving single-dish field) so daily totals are never mislabeled "~X kcal / phần".
        return new FoodChatResponse(true, sb.toString().trim(), List.of(), null, "FOODAI_LOCAL_DATA");
    }

    private static LocalDate parseIsoLocalDate(String raw) {
        if (raw == null || raw.isBlank()) return null;
        String trimmed = raw.trim();
        if (!trimmed.matches("\\d{4}-\\d{2}-\\d{2}")) return null;
        try {
            return LocalDate.parse(trimmed);
        } catch (Exception ignored) {
            return null;
        }
    }

    private static String fmtExactChatKcal(BigDecimal val) {
        if (val == null) return "—";
        BigDecimal scaled = val.setScale(2, RoundingMode.HALF_UP).stripTrailingZeros();
        return scaled.scale() < 0 ? scaled.setScale(0, RoundingMode.UNNECESSARY).toPlainString() : scaled.toPlainString();
    }

    private static LocalDate parseRequestedDate(String norm, LocalDate today) {
        if (norm.contains("hom qua")) return today.minusDays(1);
        java.util.regex.Matcher iso = java.util.regex.Pattern.compile("(\\d{4})-(\\d{1,2})-(\\d{1,2})").matcher(norm);
        if (iso.find()) {
            try { return LocalDate.of(Integer.parseInt(iso.group(1)), Integer.parseInt(iso.group(2)), Integer.parseInt(iso.group(3))); }
            catch (Exception ignored) {}
        }
        java.util.regex.Matcher dmy = java.util.regex.Pattern.compile("(\\d{1,2})/(\\d{1,2})(?:/(\\d{4}))?").matcher(norm);
        if (dmy.find()) {
            try {
                int y = dmy.group(3) != null ? Integer.parseInt(dmy.group(3)) : today.getYear();
                return LocalDate.of(y, Integer.parseInt(dmy.group(2)), Integer.parseInt(dmy.group(1)));
            } catch (Exception ignored) {}
        }
        return null;
    }

    private FoodChatResponse tryCatalogExplainOrCompare(String message) {
        String norm = normalize(message);
        // Explain VERIFIED vs ESTIMATED vs PENDING nutrition data
        if (norm.contains("verified") || norm.contains("estimated") || norm.contains("pending")
                || (norm.contains("chua co") && (norm.contains("calo") || norm.contains("dinh duong")))
                || (norm.contains("uoc tinh") && norm.contains("dinh duong"))) {
            String reply = "FoodAI phân loại dữ liệu dinh dưỡng thành 3 trạng thái minh bạch: "
                    + "(1) VERIFIED (11 biến thể): đối chiếu trực tiếp từ bảng thành phần thực phẩm gốc (NIN Việt Nam / USDA FDC) — vẫn là giá trị tham chiếu, không phải đo phòng lab trên khẩu phần thực tế của bạn; "
                    + "(2) ESTIMATED (137 biến thể): ước tính minh bạch từ công thức thành phần có nguồn và gắn nhãn Ước tính; "
                    + "(3) PENDING (30 biến thể, gồm 20 lựa chọn 'Khác'): chưa đủ nguồn tin cậy nên hiển thị '—' (tuyệt đối không quy về 0 kcal).";
            return new FoodChatResponse(true, reply, List.of(), null, "FOODAI_LOCAL_DATA");
        }
        // Compare two food variants from live catalog
        if ((norm.contains("so sanh") || norm.contains("khac nhau")) && variants != null) {
            List<FoodVariant> avail = variants.findAllAvailablePublished();
            List<FoodVariant> matched = new ArrayList<>();
            for (FoodVariant v : avail) {
                String vn = normalize(v.getNameVi());
                if (vn.length() >= 5 && norm.contains(vn)) {
                    matched.add(v);
                }
            }
            if (matched.size() >= 2) {
                FoodVariant a = matched.get(0), b = matched.get(1);
                BigDecimal ga = resolveMediumGrams(a), gb = resolveMediumGrams(b);
                String reply = String.format(
                        "So sánh từ danh mục HITL: %s (%s kcal/100g, đạm %sg/100g%s) vs %s (%s kcal/100g, đạm %sg/100g%s). "
                                + "Chênh lệch dinh dưỡng phụ thuộc vào thành phần nhân/chế biến và khẩu phần thực tế.",
                        a.getNameVi(), a.getCaloriesPer100gKcal().setScale(0, RoundingMode.HALF_UP), a.getProteinPer100gG().setScale(1, RoundingMode.HALF_UP),
                        ga != null ? ", phần vừa " + ga.stripTrailingZeros().toPlainString() + "g ~" + a.getCaloriesPer100gKcal().multiply(ga).divide(new BigDecimal("100"), 0, RoundingMode.HALF_UP) + " kcal" : "",
                        b.getNameVi(), b.getCaloriesPer100gKcal().setScale(0, RoundingMode.HALF_UP), b.getProteinPer100gG().setScale(1, RoundingMode.HALF_UP),
                        gb != null ? ", phần vừa " + gb.stripTrailingZeros().toPlainString() + "g ~" + b.getCaloriesPer100gKcal().multiply(gb).divide(new BigDecimal("100"), 0, RoundingMode.HALF_UP) + " kcal" : "");
                return new FoodChatResponse(true, reply, List.of(a.getNameVi(), b.getNameVi()), null, "FOODAI_LOCAL_DATA");
            }
        }
        return null;
    }

    private BigDecimal resolveMediumGrams(FoodVariant v) {
        if (portions == null || v == null || v.getId() == null) return null;
        List<FoodPortion> list = portions.findByVariantIdAndActiveTrueOrderByDisplayOrderAsc(v.getId());
        if (list.isEmpty() && v.getFood() != null && v.getFood().getId() != null) {
            list = portions.findByFoodIdAndVariantIsNullAndActiveTrueOrderByDisplayOrderAsc(v.getFood().getId());
        }
        return list.stream().filter(p -> p.getPortionKey() == FoodPortion.PortionKey.MEDIUM)
                .map(FoodPortion::getGrams).findFirst().orElse(null);
    }

    private static String normalize(String s) {
        String n = Normalizer.normalize(s == null ? "" : s, Normalizer.Form.NFD).replaceAll("\\p{M}+", "");
        return n.replace('đ', 'd').replace('Đ', 'd').toLowerCase(Locale.ROOT);
    }

    private boolean checkRateLimit(String userKey) {
        if (userKey == null || userKey.isBlank()) userKey = "anonymous";
        String key = userKey.toLowerCase(Locale.ROOT);
        long now = System.currentTimeMillis();
        RateBucket bucket = rateBuckets.compute(key, (k, existing) -> {
            if (existing == null || now - existing.windowStart > 60_000) {
                return new RateBucket(now, new AtomicInteger(0));
            }
            return existing;
        });
        return bucket.count.incrementAndGet() <= rateLimitPerMinute;
    }

    private record RateBucket(long windowStart, AtomicInteger count) {}
}
