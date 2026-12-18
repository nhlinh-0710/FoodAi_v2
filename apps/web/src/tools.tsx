import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  ArrowRight,
  MapPin,
  Search,
  Send,
  Shuffle,
  Check,
  MessageCircle,
  SlidersHorizontal,
} from "lucide-react";
import {
  request,
  refresh,
  meals,
  number,
  pic,
  quality,
  type Recs,
  type Variant,
  useData,
} from "./api";
import { useSpace, ErrorBox, Empty, Loading, Modal, useSubmit } from "./ui";
const allergies = {
  seafood: "Hải sản",
  shellfish: "Giáp xác",
  peanut: "Đậu phộng",
  dairy: "Sữa",
  egg: "Trứng",
  soy: "Đậu nành",
  wheat_gluten: "Lúa mì",
  sesame: "Mè",
};
const prefs = {
  vegetarian: "Ăn chay",
  high_protein: "Giàu đạm",
  low_fat: "Ít béo",
  low_carb: "Ít tinh bột",
};
function Profile() {
  const { me, notify } = useSpace(),
    p = me.profile;
  const [revision, saved] = useState(me.revision);
  const { run, error, busy } = useSubmit();
  return (
    <form
      className="columns"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const tags = (key: string, opts: Record<string, string>) =>
          f
            .getAll(key)
            .map((v) => ({ key: String(v), label: opts[String(v)] }));
        const a = tags("allergy", allergies),
          pref = tags("pref", prefs);
        void run(async () => {
          const result = await request<{ revision: number }>(
            "me/workspace",
            {
              settings: { timezoneName: f.get("zone") },
              profile: {
                fullName: f.get("name"),
                ageYears: Number(f.get("age")),
                weightKg: Number(f.get("weight")),
                heightCm: Number(f.get("height")),
                activityLevel: f.get("activity"),
                biologicalSex: f.get("sex"),
                allergies: a,
                preferences: pref,
                allergyDeclarationStatus: a.length
                  ? "HAS_ALLERGIES"
                  : f.get("none")
                    ? "NONE_DECLARED"
                    : "UNDECLARED",
              },
            },
            "PATCH",
            { "If-Match": JSON.stringify(String(revision)) },
          );
          saved(result.revision);
          await refresh();
          notify("Đã lưu hồ sơ");
        });
      }}
    >
      <div className="panel flow">
        <h2>Thông tin cá nhân</h2>
        <small>{me.user.email}</small>
        <label>
          Họ và tên
          <input
            name="name"
            defaultValue={me.user.fullName}
            maxLength={150}
            required
          />
        </label>
        <div className="inputs">
          <label>
            Tuổi
            <input
              type="number"
              name="age"
              min="1"
              max="120"
              required
              defaultValue={p.ageYears ?? ""}
            />
          </label>
          <label>
            Giới tính sinh học
            <select name="sex" defaultValue={p.biologicalSex}>
              <option value="UNSPECIFIED">Chưa cung cấp</option>
              <option value="MALE">Nam</option>
              <option value="FEMALE">Nữ</option>
            </select>
          </label>
        </div>
        <div className="inputs">
          <label>
            Chiều cao (cm)
            <input
              type="number"
              name="height"
              min="30"
              max="300"
              step=".01"
              defaultValue={p.heightCm ?? ""}
              required
            />
          </label>
          <label>
            Cân nặng (kg)
            <input
              type="number"
              name="weight"
              min="1"
              max="600"
              step=".01"
              defaultValue={p.currentWeightKg ?? ""}
              required
            />
          </label>
        </div>
        <label>
          Vận động
          <select name="activity" defaultValue={p.activityLevel || ""} required>
            <option value="">Chọn mức vận động</option>
            {Object.entries({
              SEDENTARY: "Ít vận động",
              LIGHT: "Nhẹ",
              MODERATE: "Vừa phải",
              ACTIVE: "Nhiều",
              VERY_ACTIVE: "Rất nhiều",
            }).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label>
          Múi giờ
          <select name="zone" defaultValue={me.settings.timezoneName}>
            {[
              ...new Set([
                me.settings.timezoneName,
                "Asia/Ho_Chi_Minh",
                ...Intl.supportedValuesOf("timeZone"),
              ]),
            ].map((z) => (
              <option key={z}>{z}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="panel flow">
        <h2>Dị ứng</h2>
        <p>
          Chọn tất cả thực phẩm bạn cần tránh. Luôn kiểm tra thành phần và nguy
          cơ nhiễm chéo.
        </p>
        <div className="checks">
          {Object.entries(allergies).map(([key, label]) => (
            <label key={key}>
              <input
                type="checkbox"
                name="allergy"
                value={key}
                defaultChecked={p.allergies.some((a) => a.key === key)}
              />
              {label}
            </label>
          ))}
        </div>
        <label className="check">
          <input
            type="checkbox"
            name="none"
            defaultChecked={p.allergyDeclarationStatus === "NONE_DECLARED"}
          />
          Không có dị ứng đã biết
        </label>
        <h2>Sở thích ăn uống</h2>
        <div className="checks">
          {Object.entries(prefs).map(([key, label]) => (
            <label key={key}>
              <input
                type="checkbox"
                name="pref"
                value={key}
                defaultChecked={p.preferences.some((a) => a.key === key)}
              />
              {label}
            </label>
          ))}
        </div>
        <ErrorBox error={error} />
        <button className="primary" disabled={busy}>
          <Check />
          Lưu hồ sơ
        </button>
        <Link className="subtle" to="/muc-tieu">
          Đến mục tiêu dinh dưỡng <ArrowRight />
        </Link>
      </div>
    </form>
  );
}
function Goals() {
  const { me, day, notify } = useSpace(),
    [goal, set] = useState(day.goalType || "MAINTAIN"),
    [eligible, accept] = useState(false),
    { run, busy, error } = useSubmit();
  const p = me.profile,
    ready =
      p.ageYears != null &&
      p.ageYears >= 18 &&
      p.ageYears < 60 &&
      p.biologicalSex !== "UNSPECIFIED" &&
      !!p.currentWeightKg &&
      !!p.heightCm &&
      !!p.activityLevel;
  const preview = useData<{
    dailyCaloriesKcal: number;
    estimatedBmrKcal: number;
    estimatedTdeeKcal: number;
    proteinTargetG: number;
    carbsTargetG: number;
    fatTargetG: number;
  }>(
    "me/goals/preview",
    { goalType: goal, eligibilityConfirmed: eligible },
    ready && eligible,
  );
  const v = preview.data;
  return (
    <div className="columns">
      <section className="panel flow">
        <h2>Mục tiêu dinh dưỡng</h2>
        <p>
          Ước tính theo công thức Mifflin–St Jeor cho người trưởng thành từ 18
          đến 59 tuổi. Không dùng khi mang thai, cho con bú hoặc có nhu cầu y tế
          đặc biệt. Hãy hỏi chuyên gia nếu cần tư vấn riêng.
        </p>
        {!ready ? (
          <div className="notice">
            Cần đủ tuổi áp dụng, chiều cao, cân nặng, giới tính và mức vận động.
          </div>
        ) : (
          <>
            <label className="check">
              <input
                type="checkbox"
                checked={eligible}
                onChange={(e) => accept(e.target.checked)}
              />
              Tôi thuộc nhóm áp dụng và không có tình trạng đặc biệt nêu trên.
            </label>
            <label>
              Mong muốn
              <select value={goal} onChange={(e) => set(e.target.value)}>
                <option value="MAINTAIN">Duy trì cân nặng</option>
                <option value="LOSE">Giảm cân</option>
                <option value="GAIN">Tăng cân</option>
              </select>
            </label>
          </>
        )}
        <Link to="/ho-so" className="subtle">
          Cập nhật hồ sơ <ArrowRight />
        </Link>
      </section>
      <section className="panel flow">
        <h2>{eligible ? "Xem trước" : "Mục tiêu hiện tại"}</h2>
        <ErrorBox error={preview.error || error} />
        {eligible && v ? (
          <>
            <h1>{number(v.dailyCaloriesKcal)} kcal</h1>
            <p>
              Chuyển hóa cơ bản {number(v.estimatedBmrKcal)} kcal · Tổng tiêu
              hao {number(v.estimatedTdeeKcal)} kcal
            </p>
            <div className="tint">
              Đạm {number(v.proteinTargetG)} g · Tinh bột{" "}
              {number(v.carbsTargetG)} g · Béo {number(v.fatTargetG)} g
            </div>
            <button
              className="primary"
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  await request(
                    "me/goals",
                    { goalType: goal, eligibilityConfirmed: eligible },
                    "PUT",
                    { "If-Match": JSON.stringify(String(me.revision)) },
                  );
                  await refresh();
                  accept(false);
                  notify("Đã cập nhật mục tiêu");
                })
              }
            >
              Lưu mục tiêu
            </button>
          </>
        ) : (
          <p>
            {day.targetDailyCaloriesKcal
              ? number(day.targetDailyCaloriesKcal) + " kcal mỗi ngày"
              : "Chưa đặt mục tiêu cho ngày này."}
          </p>
        )}
      </section>
    </div>
  );
}
function Recommend({ out }: { out: boolean }) {
  const { day, date } = useSpace(),
    [meal, choose] = useState("LUNCH"),
    [budget, set] = useState("");
  const rec = useData<Recs>("recommendations/eat-out", {
    date,
    mealType: meal,
    limit: 12,
    maxBudgetVnd: Number(budget) || null,
  });
  return (
    <div className="flow">
      <div className="panel flow">
        <div className="between">
          <h2>
            {day.targetDailyCaloriesKcal
              ? "Còn " + number(day.remainingCaloriesKcal) + " kcal"
              : "Gợi ý tham khảo"}
          </h2>
          <Link to="/ho-so" className="subtle">
            <SlidersHorizontal />
            Sở thích
          </Link>
        </div>
        <div className="inputs">
          <label>
            Bữa ăn
            <select value={meal} onChange={(e) => choose(e.target.value)}>
              {Object.entries(meals).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label>
            Ngân sách (đ)
            <input
              type="number"
              min={1}
              max={100000000}
              placeholder="Không giới hạn"
              value={budget}
              onChange={(e) => set(e.target.value)}
            />
          </label>
        </div>
        <small>
          {rec.data?.allergyDisclaimerVi} Giá tham khảo tại Đà Nẵng. Luôn kiểm
          tra thành phần tại quán.
        </small>
      </div>
      <ErrorBox error={rec.error} />
      {rec.isPending ? (
        <Loading />
      ) : rec.data && !rec.data.recommendations.length ? (
        <Empty>Chưa có món đáp ứng các điều kiện.</Empty>
      ) : (
        <div className="grid3">
          {rec.data?.recommendations.map((r) => (
            <article className="food" key={r.variantId}>
              <img src={pic(r.foodId)} alt="" />
              <div className="foodText flow">
                <small>
                  {quality(r.dataQuality)} · {number(r.caloriesKcal)} kcal
                </small>
                <h3>{r.variantNameVi}</h3>
                <div>{r.portionLabelVi}</div>
                {r.referencePriceVnd && (
                  <b>
                    {number(r.referencePriceVnd.min)} –{" "}
                    {number(r.referencePriceVnd.max)} đ
                  </b>
                )}
                <details>
                  <summary>Vì sao gợi ý?</summary>
                  {r.reasons.map((why, i) => (
                    <p key={i}>{why}</p>
                  ))}
                </details>
                <Link
                  className="secondary"
                  to={
                    out
                      ? "/ban-do?q=" +
                        encodeURIComponent(
                          r.placeSearchKeyword || r.variantNameVi,
                        )
                      : "/quet?food=" +
                        r.foodId +
                        "&variant=" +
                        r.variantId +
                        "&portion=" +
                        r.portionKey
                  }
                >
                  {out ? (
                    <>
                      <MapPin />
                      Tìm quán
                    </>
                  ) : (
                    <>
                      Chọn món
                      <ArrowRight />
                    </>
                  )}
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
type Dish = {
  nameVi: string;
  foodId: number | null;
  recipeId: number | null;
  dishKey: string;
};
function Detail({ dish, close }: { dish: Dish; close: () => void }) {
  const variants = useData<{ variants: Variant[] }>(
    "foods/" + dish.foodId + "/variants",
    undefined,
    !!dish.foodId,
  );
  return (
    <Modal title={dish.nameVi} close={close}>
      {dish.foodId ? (
        <>
          <img className="cover" src={pic(dish.foodId)} alt="" />
          <ErrorBox error={variants.error} />
          <p>Dinh dưỡng trên 100 g · Chọn biến thể để ghi bữa ăn</p>
          {variants.data?.variants.map((v) => (
            <Link
              className="listLine"
              key={v.id}
              to={
                "/quet?food=" +
                dish.foodId +
                "&variant=" +
                v.id +
                "&portion=" +
                (v.portions.length ? "MEDIUM" : "grams")
              }
            >
              <div>
                {v.nameVi}
                <small>{quality(v.dataQuality)}</small>
              </div>
              <b>{number(v.caloriesPer100gKcal)} kcal</b>
            </Link>
          ))}
        </>
      ) : (
        <Link className="primary" to={"/nau-an?id=" + dish.recipeId}>
          Mở công thức <ArrowRight />
        </Link>
      )}
    </Modal>
  );
}
function Discover({ gacha }: { gacha: boolean }) {
  const [mode, filter] = useState("ALL"),
    [q, set] = useState(""),
    [dish, open] = useState<Dish>(),
    [picked, pick] = useState<Dish | null>(),
    [seen, add] = useState<string[]>([]),
    { busy, error, run } = useSubmit();
  const feed = useData<{
    items: Dish[];
    allergyContext: { safetyNotice: string };
  }>("discovery/feed?size=50&mode=" + mode + "&q=" + encodeURIComponent(q));
  const items = feed.data?.items || [];
  return (
    <div className="flow">
      <div className="toolbar">
        {!gacha && (
          <div className="field">
            <Search />
            <input
              aria-label="Tìm món ăn"
              placeholder="Tìm món ăn, công thức…"
              value={q}
              maxLength={100}
              onChange={(e) => set(e.target.value)}
            />
          </div>
        )}
        <select
          aria-label="Hình thức"
          value={mode}
          onChange={(e) => {
            filter(e.target.value);
            pick(undefined);
            add([]);
          }}
          disabled={busy}
        >
          <option value="ALL">Tất cả món</option>
          <option value="EAT_OUT">Ăn ngoài</option>
          <option value="COOK_HOME">Nấu tại nhà</option>
        </select>
      </div>
      <small>{feed.data?.allergyContext.safetyNotice}</small>
      <ErrorBox error={error || feed.error} />
      {feed.isPending ? (
        <Loading />
      ) : gacha ? (
        <section className="panel gacha">
          <img
            className={busy ? "spinning" : ""}
            src={picked ? pic(picked.foodId) : "/bowl.jpg"}
            alt=""
          />
          <h2>
            {picked?.nameVi ||
              (picked === null ? "Đã hết món phù hợp" : "Hôm nay ăn gì?")}
          </h2>
          <p>
            {items.length} món trong bộ lọc. Kiểm tra dị ứng và nguyên liệu
            trước khi ăn.
          </p>
          <div className="row">
            {picked && (
              <button className="secondary" onClick={() => open(picked)}>
                Xem món
              </button>
            )}
            <button
              className="primary"
              disabled={busy || !items.length}
              onClick={() =>
                void run(async () => {
                  const ex = picked === null ? [] : seen;
                  const result = await request<{ dish: Dish | null }>(
                    "discovery/gacha",
                    { mode, excludeDishKeys: ex },
                  );
                  pick(result.dish);
                  add(result.dish ? [...ex, result.dish.dishKey] : []);
                })
              }
            >
              <Shuffle />
              {picked
                ? "Quay tiếp"
                : picked === null
                  ? "Quay lại từ đầu"
                  : "Quay chọn món"}
            </button>
          </div>
        </section>
      ) : !items.length ? (
        <Empty>Không tìm thấy món phù hợp.</Empty>
      ) : (
        <div className="grid3">
          {items.map((d) => (
            <button key={d.dishKey} className="food" onClick={() => open(d)}>
              {d.foodId && <img src={pic(d.foodId)} alt="" />}
              <div className="foodText">
                <small>{d.foodId ? "Món ăn" : "Công thức tại nhà"}</small>
                <div className="between">
                  <h3>{d.nameVi}</h3>
                  <ArrowRight />
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
      {dish && <Detail dish={dish} close={() => open(undefined)} />}
    </div>
  );
}
function Assistant() {
  const { date, day } = useSpace(),
    [q, set] = useState(""),
    [turns, log] = useState<{ q: string; a: string }[]>([]),
    { run, busy, error } = useSubmit();
  const ask = (text: string) =>
    void run(async () => {
      if (!text.trim()) return;
      const out = await request<{ reply: string }>("chat/food-assistant", {
        message: text,
        contextDate: date,
        history: [],
      });
      log([...turns, { q: text, a: out.reply }]);
      set("");
    });
  return (
    <section className="panel flow chat">
      <div className="row">
        <MessageCircle />
        <h2>Trợ lý dinh dưỡng</h2>
      </div>
      <p>
        Tra cứu từ nhật ký và danh mục FoodAI. Câu trả lời chỉ để tham khảo.
      </p>
      <div className="tint">
        Đã ghi {day.recordedItemCount} món · {number(day.consumedCaloriesKcal)}{" "}
        kcal · {date.split("-").reverse().join("/")}
      </div>
      <div className="conversation" aria-live="polite">
        {turns.map(({ q, a }, i) => (
          <div key={i}>
            <p>{q}</p>
            <div>{a}</div>
          </div>
        ))}
      </div>
      <div className="toolbar">
        {[
          "Tổng calo ngày " + date + "?",
          "Mục tiêu calo còn lại?",
          "Dữ liệu ước tính là gì?",
        ].map((s) => (
          <button
            className="secondary"
            key={s}
            disabled={busy}
            onClick={() => ask(s)}
          >
            {s}
          </button>
        ))}
      </div>
      <ErrorBox error={error} />
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          ask(q);
        }}
      >
        <input
          value={q}
          required
          maxLength={500}
          aria-label="Tin nhắn"
          onChange={(e) => set(e.target.value)}
          placeholder="Hỏi về bữa ăn của bạn…"
        />
        <button className="primary" disabled={busy} aria-label="Gửi">
          <Send />
        </button>
      </form>
    </section>
  );
}
export default function Tools() {
  switch (useLocation().pathname) {
    case "/ho-so":
      return <Profile />;
    case "/muc-tieu":
      return <Goals />;
    case "/an-ngoai":
      return <Recommend out />;
    case "/goi-y":
      return <Recommend out={false} />;
    case "/tro-ly":
      return <Assistant />;
    case "/gacha":
      return <Discover gacha />;
    default:
      return <Discover gacha={false} />;
  }
}
