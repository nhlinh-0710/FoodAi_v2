import { useState, useEffect, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Camera,
  CloudUpload,
  Plus,
  Trash2,
  Check,
  ScanLine,
  ImagePlus,
} from "lucide-react";
import { fromZonedTime, formatInTimeZone } from "date-fns-tz";
import {
  request,
  refresh,
  useData,
  meals,
  number,
  quality,
  type Catalog,
  type Variant,
  type Nutrition,
  type MealKey,
} from "./api";
import { useSpace, useSubmit, ErrorBox, Loading } from "./ui";
type Detection = {
  id: number;
  predictedFoodId: number;
  predictedFoodName: string;
  confidenceScore: number;
  bboxX: number;
  bboxY: number;
  bboxWidth: number;
  bboxHeight: number;
};
type Session = { sessionId: number; status: string; items: Detection[] };
type Draft = {
  id: string;
  food: number;
  variant: number;
  portion: string;
  grams: string;
  qty: string;
  custom: string;
  det?: Detection;
};
type Selection = {
  foodId: number;
  variantId: number;
  customVariantName?: string;
  portionKey?: string;
  quantity?: number;
  consumedGrams?: number;
};
type Preview = {
  items: {
    nutrition: Nutrition | null;
    dataQuality: string | null;
    nutritionSource: string | null;
    grams: number;
    error: string | null;
  }[];
};
function make(food = 0, variant = 0, portion = "", det?: Detection): Draft {
  return {
    id: crypto.randomUUID(),
    food,
    variant,
    portion,
    det,
    grams: "",
    qty: "1",
    custom: "",
  };
}
function payload(d: Draft): Selection {
  return {
    foodId: d.food,
    variantId: d.variant,
    ...(d.custom.trim() ? { customVariantName: d.custom.trim() } : {}),
    ...(d.portion && d.portion !== "grams"
      ? { portionKey: d.portion, quantity: Number(d.qty) }
      : { consumedGrams: Number(d.grams) }),
  };
}
function Pick({
  d,
  catalog,
  index,
  update,
  remove,
  disabled,
}: {
  d: Draft;
  catalog: Catalog;
  index: number;
  update: (d: Draft) => void;
  remove: () => void;
  disabled: boolean;
}) {
  const variants = useData<{ variants: Variant[] }>(
    "foods/" + d.food + "/variants",
    undefined,
    d.food > 0,
  );
  const v = variants.data?.variants.find((v) => v.id === d.variant);
  const valid =
    d.food > 0 &&
    v &&
    (!v.other || d.custom.trim()) &&
    (d.portion === "grams"
      ? Number(d.grams) > 0
      : Number(d.qty) > 0 && !!d.portion);
  const preview = useData<Preview>(
    "nutrition/preview",
    { items: [payload(d)] },
    !!valid,
  );
  const p = preview.data?.items[0];
  return (
    <fieldset className="panel flow" disabled={disabled}>
      <div className="between">
        <h3>Món {index + 1}</h3>
        <button
          type="button"
          aria-label={"Bỏ món " + (index + 1)}
          onClick={remove}
        >
          <Trash2 />
        </button>
      </div>
      {d.det && (
        <small>
          AI nhận diện {d.det.predictedFoodName} · Độ tin cậy{" "}
          {number(Math.round(d.det.confidenceScore * 100))}%
        </small>
      )}
      <label>
        Nhóm món
        <select
          required
          value={d.food || ""}
          onChange={(e) =>
            update({
              ...d,
              food: +e.target.value,
              variant: 0,
              portion: "",
              custom: "",
              grams: "",
              qty: "1",
            })
          }
        >
          <option value="">Chọn món ăn</option>
          {catalog.items.map((f) => (
            <option key={f.id} value={f.id}>
              {f.nameVi}
            </option>
          ))}
        </select>
      </label>
      <ErrorBox error={variants.error} />
      {!!d.food && (
        <label>
          Biến thể
          <select
            required
            value={d.variant || ""}
            onChange={(e) => {
              const choice = variants.data?.variants.find(
                (v) => v.id === +e.target.value,
              );
              update({
                ...d,
                variant: +e.target.value,
                custom: "",
                portion: choice?.portions.find((p) => p.portionKey === "MEDIUM")
                  ? "MEDIUM"
                  : "grams",
                grams: "",
                qty: "1",
              });
            }}
          >
            <option value="">Chọn biến thể</option>
            {variants.data?.variants.map((v) => (
              <option key={v.id} value={v.id}>
                {v.nameVi}
              </option>
            ))}
          </select>
        </label>
      )}
      {v && (
        <>
          {v.other && (
            <label>
              Tên món cụ thể
              <input
                required
                value={d.custom}
                maxLength={200}
                onChange={(e) => update({ ...d, custom: e.target.value })}
              />
            </label>
          )}
          <div className="inputs">
            <label>
              Khẩu phần
              <select
                value={d.portion}
                required
                onChange={(e) => update({ ...d, portion: e.target.value })}
              >
                {v.portions.map((p) => (
                  <option value={p.portionKey} key={p.portionKey}>
                    {p.labelVi}
                  </option>
                ))}
                <option value="grams">Tự nhập gram</option>
              </select>
            </label>
            {d.portion === "grams" ? (
              <label>
                Khối lượng (g)
                <input
                  type="number"
                  min=".01"
                  max="5000"
                  step=".01"
                  required
                  value={d.grams}
                  onChange={(e) => update({ ...d, grams: e.target.value })}
                />
              </label>
            ) : (
              <label>
                Số phần
                <input
                  type="number"
                  min=".01"
                  max="20"
                  step=".01"
                  required
                  value={d.qty}
                  onChange={(e) => update({ ...d, qty: e.target.value })}
                />
              </label>
            )}
          </div>
          <ErrorBox error={preview.error} />
          {valid && preview.isPending ? (
            <Loading />
          ) : (
            p && (
              <div className="tint">
                <div className="between">
                  <b>
                    {p.nutrition?.caloriesKcal != null
                      ? number(p.nutrition.caloriesKcal) + " kcal"
                      : "Chưa có dinh dưỡng"}
                  </b>
                  <small>{number(p.grams)} g</small>
                </div>
                <small>{quality(p.dataQuality)}</small>
                {p.nutrition?.caloriesKcal != null && (
                  <p>
                    Đạm {number(p.nutrition.proteinG)} g · Tinh bột{" "}
                    {number(p.nutrition.carbsG)} g · Béo{" "}
                    {number(p.nutrition.fatG)} g
                  </p>
                )}
                {p.nutritionSource && (
                  <details>
                    <summary>Nguồn tham khảo</summary>
                    {p.nutritionSource}
                  </details>
                )}
                <ErrorBox error={p.error ? Error(p.error) : null} />
              </div>
            )
          )}
        </>
      )}
    </fieldset>
  );
}
export default function Scan() {
  const [q] = useSearchParams(),
    nav = useNavigate(),
    catalog = useData<Catalog>("foods?size=50");
  const { date, day, notify } = useSpace(),
    { run, error, setError, busy } = useSubmit();
  const [meal, setMeal] = useState<MealKey>(
      (q.get("meal") as MealKey) || "LUNCH",
    ),
    [time, setTime] = useState(
      formatInTimeZone(new Date(), day.timezone, "HH:mm"),
    );
  const [rows, setRows] = useState<Draft[]>(() =>
    q.has("food") || q.has("manual")
      ? [
          make(
            Number(q.get("food")),
            Number(q.get("variant")),
            q.get("portion") || "MEDIUM",
          ),
        ]
      : [],
  );
  const [session, setResult] = useState<Session>(),
    [image, setImage] = useState(""),
    [phase, setPhase] = useState("");
  const key = useRef(crypto.randomUUID()),
    last = useRef(""),
    abort = useRef(new AbortController());
  useEffect(() => () => abort.current.abort(), []);
  useEffect(
    () => () => {
      if (image) URL.revokeObjectURL(image);
    },
    [image],
  );
  const scan = (file?: File) => {
    if (!file || busy) return;
    void run(async () => {
      if (
        !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
        file.size > 10485760
      )
        throw Error("Chọn ảnh PNG, JPG hoặc WebP tối đa 10 MB.");
      const signal = abort.current.signal;
      setResult(undefined);
      setImage(URL.createObjectURL(file));
      setPhase("Đang tải ảnh…");
      const form = new FormData();
      form.append("file", file);
      try {
        const upload = await request<{ secureUrl: string }>(
          "images/upload",
          form,
          "POST",
          {},
          signal,
        );
        let s = await request<Session>(
          "recognitions/sessions",
          {
            imageUrl: upload.secureUrl,
            fileSizeBytes: file.size,
            mimeType: file.type,
          },
          "POST",
          {},
          signal,
        );
        setPhase("Đang nhận diện món ăn…");
        for (
          let i = 0;
          i < 50 && ["PROCESSING", "UPLOADED"].includes(s.status);
          i++
        ) {
          await new Promise((resolve) => setTimeout(resolve, 700));
          s = await request<Session>(
            "recognitions/" + s.sessionId,
            undefined,
            "GET",
            {},
            signal,
          );
        }
        if (s.status !== "COMPLETED")
          throw Error("Chưa nhận diện được ảnh. Bạn có thể thêm món thủ công.");
        setResult(s);
        setRows(s.items.map((d) => make(d.predictedFoodId || 0, 0, "", d)));
      } finally {
        setPhase("");
      }
    });
  };
  const submit = () =>
    void run(async () => {
      if (!rows.length || rows.some((d) => !d.variant || !d.food))
        throw Error("Chọn món và biến thể trước khi lưu.");
      const items = rows.map((d) =>
        d.det ? { recognitionItemId: d.det.id } : payload(d),
      );
      const reviews =
        session?.items.map((det) => {
          const row = rows.find((d) => d.det?.id === det.id);
          return {
            sessionId: session.sessionId,
            itemId: det.id,
            decision: row
              ? { status: "CONFIRMED", ...payload(row) }
              : { status: "REJECTED" },
          };
        }) || [];
      const cmd = {
        meal: {
          mealType: meal,
          eatenAt: fromZonedTime(date + "T" + time, day.timezone).toISOString(),
          items,
        },
        reviews,
      };
      const signature = JSON.stringify(cmd);
      if (last.current !== signature) {
        last.current = signature;
        key.current = crypto.randomUUID();
      }
      await request("diary/confirm", cmd, "POST", {
        "Idempotency-Key": key.current,
      });
      await refresh();
      notify("Đã lưu bữa ăn");
      nav("/nhat-ky", { replace: true });
    });
  return (
    <div className="columns scan">
      <div className="flow">
        <section className="panel">
          {image ? (
            <>
              <div className="photo">
                <img src={image} alt="Ảnh bữa ăn" />
                {rows.map((r, i) => {
                  const b = r.det;
                  return b ? (
                    <span
                      key={r.id}
                      className="bbox"
                      style={{
                        left: 100 * (b.bboxX - b.bboxWidth / 2) + "%",
                        top: 100 * (b.bboxY - b.bboxHeight / 2) + "%",
                        width: 100 * b.bboxWidth + "%",
                        height: 100 * b.bboxHeight + "%",
                      }}
                    >
                      <b>{i + 1}</b>
                    </span>
                  ) : null;
                })}
              </div>
              {phase ? (
                <p aria-live="polite">{phase}</p>
              ) : (
                <div className="between padTop">
                  <span>
                    {session?.items.length
                      ? "Hãy kiểm tra từng món."
                      : "Chưa tìm thấy món. Hãy thêm thủ công."}
                  </span>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      if (
                        !rows.length ||
                        confirm("Bỏ kết quả chưa lưu để chọn ảnh khác?")
                      ) {
                        setRows([]);
                        setImage("");
                        setResult(undefined);
                        setError(null);
                      }
                    }}
                  >
                    <ImagePlus />
                    Đổi ảnh
                  </button>
                </div>
              )}
            </>
          ) : (
            <div
              className="upload"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (!rows.length) scan(e.dataTransfer.files[0]);
              }}
            >
              <ScanLine size={50} />
              <h2>Ảnh bữa ăn</h2>
              <p>Chụp từ trên cao, đủ sáng và thấy rõ từng món.</p>
              {!rows.length ? (
                <>
                  <div className="row">
                    <label className="primary">
                      <CloudUpload />
                      Tải ảnh lên
                      <input
                        type="file"
                        aria-label="Tải ảnh lên"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={(e) => scan(e.target.files?.[0])}
                      />
                    </label>
                    <label className="secondary">
                      <Camera />
                      Chụp ảnh
                      <input
                        type="file"
                        aria-label="Chụp ảnh"
                        capture="environment"
                        accept="image/*"
                        onChange={(e) => scan(e.target.files?.[0])}
                      />
                    </label>
                  </div>
                  <small>JPG, PNG, WebP · Tối đa 10 MB và 20 MP</small>
                </>
              ) : (
                <p>
                  Đang nhập thủ công. Bỏ các món đã chọn để chuyển sang quét
                  ảnh.
                </p>
              )}
            </div>
          )}
        </section>
        <p>
          AI chỉ nhận diện 20 nhóm món. Bạn xác nhận biến thể và khối lượng
          trước khi lưu. Ảnh được lưu riêng cho tài khoản.
        </p>
      </div>
      <form
        className="flow"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <div className="panel flow">
          <h2>Thông tin bữa ăn</h2>
          <div className="inputs">
            <label>
              Loại bữa
              <select
                value={meal}
                onChange={(e) => setMeal(e.target.value as MealKey)}
              >
                {Object.entries(meals).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Giờ ăn
              <input
                type="time"
                required
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </label>
          </div>
        </div>
        <ErrorBox error={catalog.error} />
        {catalog.data &&
          rows.map((r, i) => (
            <Pick
              key={r.id}
              d={r}
              catalog={catalog.data}
              index={i}
              disabled={busy}
              update={(d) =>
                setRows((prev) =>
                  prev.map((item) => (item.id === r.id ? d : item)),
                )
              }
              remove={() =>
                setRows((prev) => prev.filter((item) => item.id !== r.id))
              }
            />
          ))}
        <button
          type="button"
          className="secondary"
          disabled={busy || rows.length >= 50}
          onClick={() => setRows((prev) => [...prev, make()])}
        >
          <Plus />
          Thêm món thủ công
        </button>
        <ErrorBox error={error} />
        {!!rows.length && (
          <button className="primary" disabled={busy || !catalog.data}>
            <Check />
            {busy ? "Đang lưu…" : "Xác nhận và lưu bữa ăn"}
          </button>
        )}
      </form>
    </div>
  );
}
