package com.foodai.backend.diary;

import com.foodai.backend.dto.request.*;
import com.foodai.backend.dto.response.DiaryResponse;
import com.foodai.backend.entity.*;
import com.foodai.backend.exception.FoodApiException;
import com.foodai.backend.service.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;
import java.security.*;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

@Service
public class MealConfirmation {
    public record Review(@Positive long sessionId, @Positive long itemId,
                         @NotNull @Valid ConfirmRecognitionItemRequest decision) {}
    public record Command(@NotNull @Valid CreateDiaryMealRequest meal,
                          @NotNull @Size(max=100) List<@Valid @NotNull Review> reviews) {}
    private final JdbcTemplate jdbc;
    private final FoodDiaryService diary;
    private final RecognitionService recognition;
    private final ObjectMapper mapper;

    public MealConfirmation(JdbcTemplate jdbc, FoodDiaryService diary, RecognitionService recognition, ObjectMapper mapper) {
        this.jdbc=jdbc; this.diary=diary; this.recognition=recognition; this.mapper=mapper;
    }
    @Transactional
    public <T> T change(User user, long mealId, String ifMatch, java.util.function.Supplier<T> mutation) {
        long expected = com.foodai.backend.common.Revision.require(ifMatch);
        int changed = jdbc.update("UPDATE diary_meals SET revision=revision+1 WHERE id=? AND user_id=? AND revision=?",
                mealId, user.getId(), expected);
        if (changed != 1) {
            var own = jdbc.queryForList("SELECT id FROM diary_meals WHERE id=? AND user_id=? FOR UPDATE",
                    Long.class, mealId, user.getId());
            if (own.isEmpty()) throw new FoodApiException(HttpStatus.NOT_FOUND, "Không tìm thấy bữa ăn.");
            throw com.foodai.backend.common.Revision.stale();
        }
        // The revision increment is rolled back if validation or the mutation fails.
        return mutation.get();
    }

    @Transactional
    public DiaryResponse.Meal save(User user, UUID key, Command command) {
        byte[] digest;
        try { digest=MessageDigest.getInstance("SHA-256").digest(mapper.writeValueAsBytes(command)); }
        catch (NoSuchAlgorithmException e) { throw new IllegalStateException(e); }
        // Lock by user before the receipt check. InnoDB current reads also see a concurrent commit.
        jdbc.queryForObject("SELECT id FROM users WHERE id=? FOR UPDATE",Long.class,user.getId());
        var rows=jdbc.queryForList("SELECT payload_hash,meal_id FROM meal_receipts WHERE user_id=? AND request_id=? FOR UPDATE",user.getId(),key.toString());
        if (!rows.isEmpty()) {
            var row=rows.getFirst();
            if (!Arrays.equals((byte[])row.get("payload_hash"),digest) || row.get("meal_id")==null)
                throw new FoodApiException(HttpStatus.CONFLICT,"Mã yêu cầu đã được dùng hoặc bữa ăn đã bị xóa.");
            return diary.get(user,((Number)row.get("meal_id")).longValue());
        }
        for (var r:command.reviews()) recognition.confirm(r.sessionId(),r.itemId(),r.decision(),user);
        var saved=diary.create(user,command.meal());
        jdbc.update("INSERT INTO meal_receipts(user_id,request_id,payload_hash,meal_id) VALUES (?,?,?,?)",
                user.getId(),key.toString(),digest,saved.id());
        return saved;
    }
}
