import { Link } from "react-router-dom";
import { useState } from "react";
import {
  ScanLine,
  Plus,
  Flame,
  ArrowUpRight,
  ChevronRight,
  ChevronLeft,
  Sunrise,
  Sun,
  Moon,
  Apple,
  Pencil,
  Trash2,
  Wheat,
  Drumstick,
  Droplet,
} from "lucide-react";
import {
  useData,
  type Entry,
  type History,
  type MealKey,
  type Recs,
  meals,
  request,
  refresh,
  number,
  pic,
} from "./api";
import {
  useSpace,
  Loading,
  ErrorBox,
  shift,
  Modal,
  Suggestion,
  useSubmit,
  Empty,
} from "./ui";
function Energy() {
  const { day: d } = useSpace(),
    k = d.consumedCaloriesKcal,
    t = d.targetDailyCaloriesKcal;
  const percent = t && k != null ? Math.min(100, (k * 100) / t) : 0;
  const types = [
    ["protein", "Chất đạm", Drumstick],
    ["carbs", "Tinh bột", Wheat],
    ["fat", "Chất béo", Droplet],
  ] as const;
  return (
    <section className="panel energy">
      <div className="between">
        <h2>Dinh dưỡng</h2>
        <Link aria-label="Chỉnh mục tiêu" to="/muc-tieu" className="icon">
          <ArrowUpRight />
        </Link>
      </div>
      <div className="ring">
        <svg viewBox="0 0 200 200" aria-hidden="true">
          <circle cx="100" cy="100" r="86" />
          <circle
            cx="100"
            cy="100"
            r="86"
            pathLength={100}
            strokeDasharray={percent + " 100"}
          />
        </svg>
        <div>
          <Flame />
          <strong>{number(k)}</strong>
          <small>{t ? "/ " + number(t) + " kcal" : "kcal đã ghi"}</small>
        </div>
      </div>
      {t ? (
        <div className="balance">
          {(d.exceededCaloriesKcal || 0) > 0
            ? "Vượt " + number(d.exceededCaloriesKcal)
            : "Còn " + number(d.remainingCaloriesKcal)}{" "}
          kcal{d.diaryCompleteness === "PARTIAL" ? " · tạm tính" : ""}
        </div>
      ) : (
        <Link className="balance" to="/muc-tieu">
          Đặt mục tiêu <ChevronRight size={16} />
        </Link>
      )}
      {types.map(([key, label, I]) => {
        const value = d.consumedMacrosG?.[key],
          target = d.targetMacrosG?.[key];
        return (
          <div key={key} className={"macro " + key}>
            <span>
              <I />
            </span>
            <div>
              <div className="between">
                {label}
                <small>
                  {number(value)}
                  {target ? " / " + number(target) : ""} g
                </small>
              </div>
              <div className="bar">
                <div
                  style={{
                    width:
                      (target && value != null
                        ? Math.min(100, (100 * value) / target)
                        : 0) + "%",
                  }}
                />
              </div>
            </div>
          </div>
        );
      })}
      {["PARTIAL", "UNKNOWN"].includes(d.diaryCompleteness) && (
        <p className="notice">
          Một số món thiếu dữ liệu. Tổng chỉ gồm phần đã biết.
        </p>
      )}
      {d.containsUnverifiedData && <small>Có giá trị ước tính.</small>}
    </section>
  );
}
function Week() {
  const { date, change, day } = useSpace();
  const start = shift(date, -((new Date(date).getUTCDay() + 6) % 7));
  return (
    <section className="panel week">
      <div className="between">
        <h3>
          Tháng {Number(date.slice(5, 7))}, {date.slice(0, 4)}
        </h3>
        <div className="row">
          {!day.isToday && <button onClick={() => change("")}>Hôm nay</button>}
          <button
            aria-label="Tuần trước"
            onClick={() => change(shift(date, -7))}
          >
            <ChevronLeft />
          </button>
          <button aria-label="Tuần sau" onClick={() => change(shift(date, 7))}>
            <ChevronRight />
          </button>
        </div>
      </div>
      <div className="days">
        {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((name, i) => {
          const v = shift(start, i);
          return (
            <button key={v} aria-pressed={v === date} onClick={() => change(v)}>
              <small>{name}</small>
              <b>{v.slice(-2)}</b>
            </button>
          );
        })}
      </div>
    </section>
  );
}
export function Dashboard({ diary = false }: { diary?: boolean }) {
  const { date, notify } = useSpace(),
    history = useData<History>("diary/daily?date=" + date),
    rec = useData<Recs>("recommendations/eat-out", { date, limit: 3 }, !diary);
  const [edit, set] = useState<{
    path: string;
    revision: number;
    entry?: Entry;
    action: "delete" | "edit";
  }>();
  const { run, busy, error, setError } = useSubmit();
  const icons = { BREAKFAST: Sunrise, LUNCH: Sun, DINNER: Moon, SNACK: Apple };
  const close = () => {
    set(undefined);
    setError(null);
  };
  return (
    <div className="dash">
      <div className="flow">
        {!diary && (
          <section className="banner">
            <div>
              <h2>
                Bữa ăn của bạn
                <br />
                có gì hôm nay?
              </h2>
              <p>Chụp ảnh món ăn để xem dinh dưỡng và ghi vào nhật ký.</p>
              <Link to="/quet" className="primary">
                <ScanLine />
                Quét món ăn
              </Link>
            </div>
            <div className="bowl">
              <img src="/bowl.jpg" alt="Tô rau củ đầy màu sắc" />
            </div>
          </section>
        )}
        <section>
          <div className="between sectionTitle">
            <h2>{diary ? "Các bữa ăn" : "Nhật ký bữa ăn"}</h2>
            <Link className="subtle" to="/quet?manual=1">
              <Plus size={17} /> Thêm món
            </Link>
          </div>
          {history.error ? (
            <ErrorBox error={history.error} />
          ) : !history.data ? (
            <Loading />
          ) : (
            <div className="panel mealList">
              {(Object.keys(meals) as MealKey[]).map((key) => {
                const list = history.data.meals.filter(
                    (m) => m.mealType === key,
                  ),
                  I = icons[key];
                return (
                  <div key={key} className="meal">
                    <div className="between">
                      <div className="row">
                        <span className={"mealIcon " + key}>
                          <I />
                        </span>
                        <div>
                          <h3>{meals[key]}</h3>
                          {!list.length && <small>Chưa ghi món nào</small>}
                        </div>
                      </div>
                      <Link
                        aria-label={"Thêm " + meals[key]}
                        to={"/quet?manual=1&meal=" + key}
                        className="icon"
                      >
                        <Plus />
                      </Link>
                    </div>
                    {list.map((m) => (
                      <div key={m.id} className="mealEntry">
                        <div className="between">
                          <small>
                            {new Date(m.eatenAtUtc + "Z").toLocaleTimeString(
                              "vi-VN",
                              {
                                hour: "2-digit",
                                minute: "2-digit",
                                timeZone:
                                  history.data.dailyNutrition?.timezone ||
                                  "Asia/Ho_Chi_Minh",
                              },
                            )}
                          </small>
                          <button
                            onClick={() =>
                              set({
                                path: "diary/meals/" + m.id,
                                revision: m.revision,
                                action: "delete",
                              })
                            }
                          >
                            Xóa bữa
                          </button>
                        </div>
                        {m.items.map((item) => {
                          const path =
                            "diary/meals/" + m.id + "/items/" + item.id;
                          return (
                            <div key={item.id} className="item">
                              <img src={pic(item.foodId)} alt="" />
                              <div>
                                <b>
                                  {item.customVariantName ||
                                    item.variantName ||
                                    item.foodName}
                                </b>
                                <small>
                                  {number(item.consumedGrams)} g ·{" "}
                                  {item.nutrition?.caloriesKcal == null
                                    ? "Chưa có dữ liệu"
                                    : number(item.nutrition.caloriesKcal) +
                                      " kcal" +
                                      (item.unverified ? " (ước tính)" : "")}
                                </small>
                              </div>
                              <button
                                aria-label="Sửa khối lượng"
                                onClick={() =>
                                  set({
                                    path,
                                    revision: m.revision,
                                    entry: item,
                                    action: "edit",
                                  })
                                }
                              >
                                <Pencil />
                              </button>
                              <button
                                aria-label="Xóa món"
                                onClick={() =>
                                  set({
                                    path,
                                    revision: m.revision,
                                    entry: item,
                                    action: "delete",
                                  })
                                }
                              >
                                <Trash2 />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
      <div className="flow sideInfo">
        <Week />
        <Energy />
      </div>
      {!diary && (
        <section className="full">
          <div className="between sectionTitle">
            <h2>Gợi ý cho bạn</h2>
            <Link className="subtle" to="/goi-y">
              Xem tất cả <ChevronRight />
            </Link>
          </div>
          <ErrorBox error={rec.error} />
          {rec.isPending ? (
            <Loading />
          ) : rec.data?.recommendations.length ? (
            <div className="grid3">
              {rec.data.recommendations.map((r) => (
                <Suggestion key={r.variantId} r={r} />
              ))}
            </div>
          ) : (
            !rec.error && <Empty>Chưa có món phù hợp với hồ sơ.</Empty>
          )}
        </section>
      )}
      {edit && (
        <Modal
          title={
            edit.action === "edit"
              ? "Sửa khối lượng"
              : edit.entry
                ? "Xóa món ăn?"
                : "Xóa cả bữa ăn?"
          }
          close={() => !busy && close()}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const grams = Number(new FormData(e.currentTarget).get("grams"));
              void run(async () => {
                await request(
                  edit.path,
                  edit.action === "edit" ? { consumedGrams: grams } : undefined,
                  edit.action === "edit" ? "PUT" : "DELETE",
                  { "If-Match": JSON.stringify(String(edit.revision)) },
                );
                await refresh();
                close();
                notify("Đã cập nhật nhật ký");
              });
            }}
          >
            {edit.action === "edit" ? (
              <label>
                Khối lượng đã ăn (g)
                <input
                  type="number"
                  name="grams"
                  min=".01"
                  step=".01"
                  max="5000"
                  defaultValue={edit.entry?.consumedGrams ?? ""}
                  required
                />
              </label>
            ) : (
              <p>
                Dữ liệu này sẽ bị xóa khỏi nhật ký và tổng dinh dưỡng sẽ được
                tính lại. Không thể hoàn tác.
              </p>
            )}
            <ErrorBox error={error} />
            <button
              disabled={busy}
              className={edit.action === "delete" ? "danger" : "primary"}
            >
              {edit.action === "delete" ? "Xác nhận xóa" : "Lưu thay đổi"}
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
}
