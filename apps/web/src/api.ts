import { QueryClient, useQuery } from "@tanstack/react-query";
import { z } from "zod";
export const cache = new QueryClient({
  defaultOptions: {
    queries: { retry: false, staleTime: 12000, refetchOnWindowFocus: "always" },
    mutations: { retry: false },
  },
});
const session = "foodai.session.v2";
export const token = () => sessionStorage.getItem(session);
export function setSession(value?: string) {
  cache.clear();
  if (value) sessionStorage.setItem(session, value);
  else sessionStorage.removeItem(session);
  window.dispatchEvent(new Event("auth-change"));
}
const messages: Record<number, string> = {
  400: "Vui lòng kiểm tra dữ liệu đã nhập.",
  401: "Phiên đã hết hạn. Hãy đăng nhập lại.",
  403: "Bạn không có quyền thực hiện thao tác này.",
  404: "Không tìm thấy dữ liệu.",
  409: "Dữ liệu đã thay đổi. Hãy tải lại và kiểm tra.",
  412: "Phiên bản đã thay đổi. Hãy tải lại dữ liệu.",
  413: "Ảnh vượt giới hạn 10 MB hoặc 20 megapixel.",
  429: "Bạn thao tác quá nhanh. Hãy đợi một chút rồi thử lại.",
  503: "Dịch vụ tạm thời chưa sẵn sàng.",
};
export const message = (e: unknown) =>
  e instanceof Error ? e.message : "Không thể xử lý yêu cầu.";
export async function request<T>(
  path: string,
  body?: unknown,
  method = body === undefined ? "GET" : "POST",
  headers: Record<string, string> = {},
  signal?: AbortSignal,
): Promise<T> {
  const jwt = token(),
    upload = body instanceof FormData;
  const limit = AbortSignal.timeout(40000);
  let r: Response;
  try {
    r = await fetch("/api/v1/" + path, {
      method,
      headers: {
        ...(jwt ? { Authorization: "Bearer " + jwt } : {}),
        ...(!upload && body !== undefined
          ? { "Content-Type": "application/json" }
          : {}),
        ...headers,
      },
      body: upload ? body : JSON.stringify(body),
      cache: "no-store",
      signal: signal ? AbortSignal.any([signal, limit]) : limit,
    });
  } catch (e) {
    if (signal?.aborted) throw e;
    throw Error(
      limit.aborted
        ? "Yêu cầu quá thời gian. Hãy kiểm tra kết nối."
        : "Không kết nối được tới FoodAI.",
    );
  }
  const raw = await r.text();
  let v;
  try {
    v = raw ? JSON.parse(raw) : null;
  } catch {
    if (r.ok) throw Error("Phản hồi không hợp lệ.");
  }
  if (jwt !== token()) throw Error("Phiên đăng nhập đã thay đổi.");
  if (!r.ok || v?.success === false) {
    if (r.status === 401 && jwt && !path.startsWith("auth/")) setSession();
    const info = v?.message || v?.detail || v?.error?.message;
    throw Error(
      path === "auth/login" && r.status === 401
        ? "Email hoặc mật khẩu chưa đúng."
        : r.status >= 500
          ? "Dịch vụ chưa sẵn sàng. Hãy thử lại sau."
          : typeof info === "string" && /[À-ỹ]/u.test(info)
            ? info
            : messages[r.status] || "Yêu cầu không hợp lệ.",
    );
  }
  return v && typeof v === "object" && "data" in v && "success" in v
    ? v.data
    : v;
}
export const account = z.object({
  revision: z.number().int().nonnegative(),
  user: z.object({
    id: z.number(),
    role: z.enum(["USER", "ADMIN"]),
    email: z.string(),
    fullName: z.string(),
  }),
  settings: z.object({ timezoneName: z.string() }),
  profile: z.object({
    ageYears: z.number().nullable(),
    heightCm: z.number().nullable(),
    currentWeightKg: z.number().nullable(),
    biologicalSex: z.string(),
    activityLevel: z.string().nullable(),
    allergies: z.array(z.object({ key: z.string(), label: z.string() })),
    preferences: z.array(z.object({ key: z.string(), label: z.string() })),
    allergyDeclarationStatus: z.string(),
  }),
});
export type Account = z.infer<typeof account>;
export function useData<T>(
  path: string,
  body?: unknown,
  enabled = true,
  interval?: number,
) {
  return useQuery({
    queryKey: [path, body],
    queryFn: ({ signal }) => request<T>(path, body, undefined, {}, signal),
    enabled,
    refetchInterval: interval,
  });
}
const bus =
  "BroadcastChannel" in window ? new BroadcastChannel("foodai-updates") : null;
if (bus)
  bus.onmessage = () => {
    void cache.invalidateQueries();
  };
export async function refresh() {
  bus?.postMessage("refresh");
  await cache.invalidateQueries();
}
export const number = (v?: number | null) =>
  v == null ? "—" : v.toLocaleString("vi-VN", { maximumFractionDigits: 2 });
export const meals = {
  BREAKFAST: "Bữa sáng",
  LUNCH: "Bữa trưa",
  DINNER: "Bữa tối",
  SNACK: "Bữa phụ",
};
export type MealKey = keyof typeof meals;
export type N = number | null;
export type Nutrition = { caloriesKcal: N; proteinG: N; carbsG: N; fatG: N };
export type Macros = { protein: N; carbs: N; fat: N };
export type Daily = {
  effectiveDate: string;
  todayDate: string;
  timezone: string;
  isToday: boolean;
  diaryCompleteness: "EMPTY" | "UNKNOWN" | "PARTIAL" | "COMPLETE";
  consumedCaloriesKcal: N;
  targetDailyCaloriesKcal: N;
  remainingCaloriesKcal: N;
  exceededCaloriesKcal: N;
  targetMacrosG: Macros | null;
  consumedMacrosG: Macros | null;
  recordedItemCount: number;
  containsUnverifiedData: boolean;
  goalType: string | null;
};
export type Entry = {
  id: number;
  foodId: number;
  foodName: string;
  variantName: string | null;
  customVariantName: string | null;
  consumedGrams: N;
  variantId: N;
  nutrition: Nutrition | null;
  unverified: boolean;
};
export type Meal = {
  revision: number;
  id: number;
  mealType: MealKey;
  items: Entry[];
  eatenAtUtc: string;
};
export type History = { meals: Meal[]; dailyNutrition: Daily };
export type Catalog = { items: { id: number; nameVi: string }[] };
export type Variant = {
  id: number;
  foodId: number;
  nameVi: string;
  other: boolean;
  dataQuality: string | null;
  nutritionSource: string | null;
  caloriesPer100gKcal: N;
  portions: { portionKey: string; labelVi: string; grams: number }[];
};
export type Rec = {
  foodId: number;
  variantId: number;
  variantNameVi: string;
  portionLabelVi: string;
  portionKey: string;
  portionGrams: number;
  caloriesKcal: N;
  primaryReasonVi: string;
  placeSearchKeyword: string;
  reasons: string[];
  referencePriceVnd: { min: N; max: N } | null;
  dataQuality: string;
};
export type Recs = { recommendations: Rec[]; allergyDisclaimerVi: string };
export const pic = (id?: number | null) =>
  id && id <= 20
    ? "/food/" + id + (id === 20 ? ".png" : ".jpg")
    : "/family.png";
export const quality = (v: string | null) =>
  v === "VERIFIED"
    ? "Đã xác minh"
    : v === "ESTIMATED"
      ? "Ước tính"
      : "Chưa có dữ liệu";
