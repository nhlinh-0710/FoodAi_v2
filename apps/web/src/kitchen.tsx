import { useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import {
  ChefHat,
  ChevronRight,
  ShoppingBasket,
  Search,
  Check,
} from "lucide-react";
import { request, refresh, number, useData, type N } from "./api";
import { Empty, ErrorBox, useSpace, useSubmit, Loading } from "./ui";
type Stock = { ingredientKey: string; unit: string; quantity: number };
type Plan = {
  recipeId: number;
  people: number;
  pantry: Stock[];
  checked: string[];
  revision: number;
};
type Recipe = {
  title: string;
  recipeId: number;
  ingredientCount: number;
  stepCount: number;
};
type Dish = {
  nameVi: string;
  ingredients: (Stock & {
    nameVi: string;
    requiredQuantity: number;
    toBuyQuantity: number;
  })[];
  shoppingSummary: {
    estimatedTotalCostVnd: { lower: N; upper: N; status: string };
    missingPriceCount: number;
  };
  steps: { instruction: string; stepNumber: number }[];
};
function price(d?: Dish) {
  if (!d) return "…";
  const { estimatedTotalCostVnd: c, missingPriceCount: n } = d.shoppingSummary;
  return c.lower == null || c.upper == null
    ? "Chưa có giá"
    : number(c.lower) +
        " – " +
        number(c.upper) +
        " đ" +
        (n ? " · thiếu giá " + n + " nguyên liệu" : "");
}
function name(s: string) {
  return s === "data05 ref water v1" ? "Nước" : s;
}
function Editor({ initial, shopping }: { initial: Plan; shopping: boolean }) {
  const { date, notify } = useSpace(),
    [draft, set] = useState(initial),
    { run, busy, error } = useSubmit();
  const { people, recipeId, pantry, checked } = draft;
  const body = { recipeId, people, date, allowUnverifiedCost: true };
  const full = useData<Dish>("recommendations/cook-home/dish", body);
  const preview = useData<Dish>(
    "recommendations/cook-home/dish",
    { ...body, pantry },
    !!pantry.length,
  );
  const d = pantry.length ? preview.data : full.data;
  const save = (plan: Plan) =>
    void run(async () => {
      const updated = await request<Plan>("kitchen", plan, "PUT");
      set(updated);
      await refresh();
      notify("Đã lưu kế hoạch bếp");
    });
  const toggle = (key: string) => {
    const p = {
      ...draft,
      checked: checked.includes(key)
        ? checked.filter((c) => c !== key)
        : [...checked, key],
    };
    if (shopping) save(p);
    else set(p);
  };
  const remove = () => {
    if (confirm("Xóa kế hoạch và danh sách mua cho món này?"))
      void run(async () => {
        await request(
          "kitchen/" + recipeId + "?revision=" + draft.revision,
          undefined,
          "DELETE",
        );
        await refresh();
        notify("Đã xóa kế hoạch");
      });
  };
  if (!full.data)
    return full.error ? <ErrorBox error={full.error} /> : <Loading />;
  return (
    <section className="panel flow">
      <div className="between">
        <h2>{full.data.nameVi}</h2>
        {shopping ? (
          <Link className="subtle" to={"/nau-an?id=" + recipeId}>
            Sửa kế hoạch
            <ChevronRight />
          </Link>
        ) : (
          <Link to="/nau-an">Đổi món</Link>
        )}
      </div>
      {!shopping && (
        <>
          <label>
            Số người ăn
            <select
              value={people}
              onChange={(e) =>
                set({ ...draft, people: +e.target.value, checked: [] })
              }
            >
              {Array.from({ length: 20 }, (_, i) => (
                <option key={i}>{i + 1}</option>
              ))}
            </select>
          </label>
          <h3>Nguyên liệu có sẵn</h3>
          {full.data.ingredients.map((i) => (
            <div className="stock" key={i.ingredientKey}>
              <div>
                {name(i.nameVi)}
                <small>
                  Cần {number(i.requiredQuantity)} {i.unit.toLowerCase()}
                </small>
              </div>
              <input
                type="number"
                aria-label={"Đã có " + name(i.nameVi)}
                step=".01"
                min="0"
                max={i.requiredQuantity}
                placeholder="0"
                value={
                  pantry.find((p) => p.ingredientKey === i.ingredientKey)
                    ?.quantity ?? ""
                }
                onChange={(e) => {
                  const v = Math.min(i.requiredQuantity, +e.target.value);
                  const rest = pantry.filter(
                    (p) => p.ingredientKey !== i.ingredientKey,
                  );
                  if (v > 0)
                    rest.push({
                      ingredientKey: i.ingredientKey,
                      unit: i.unit,
                      quantity: v,
                    });
                  set({
                    ...draft,
                    pantry: rest,
                    checked: checked.filter((k) => k !== i.ingredientKey),
                  });
                }}
              />
              <small>{i.unit.toLowerCase()}</small>
            </div>
          ))}
        </>
      )}
      <div className="tint">
        <p>Chi phí tiêu thụ · {price(full.data)}</p>
        <b>Cần mua thêm · {price(d)}</b>
        <small>
          Giá tham khảo Đà Nẵng, tính theo lượng dùng. Giá theo gói có thể khác.
        </small>
      </div>
      <ErrorBox error={error || (pantry.length && preview.error)} />
      <h3>Danh sách mua · {people} người</h3>
      {d?.ingredients
        .filter((i) => i.toBuyQuantity > 0)
        .map((i) => (
          <label className="check" key={i.ingredientKey}>
            <input
              type="checkbox"
              disabled={busy}
              checked={checked.includes(i.ingredientKey)}
              onChange={() => toggle(i.ingredientKey)}
            />
            {name(i.nameVi)} · {number(i.toBuyQuantity)} {i.unit.toLowerCase()}
          </label>
        ))}
      {d?.ingredients.every((i) => !i.toBuyQuantity) && (
        <small>Bạn đã có đủ nguyên liệu.</small>
      )}
      {!shopping && (
        <>
          <h3>Cách làm</h3>
          {full.data.steps.map((s) => (
            <label className="check" key={s.stepNumber}>
              <input
                type="checkbox"
                checked={checked.includes("step" + s.stepNumber)}
                onChange={() => toggle("step" + s.stepNumber)}
              />
              {s.stepNumber}. {s.instruction}
            </label>
          ))}
          <button
            disabled={!d || busy}
            className="primary"
            onClick={() => save(draft)}
          >
            <Check />
            Lưu kế hoạch và danh sách mua
          </button>
          <Link to="/mua-sam" className="subtle">
            <ShoppingBasket />
            Xem danh sách mua
          </Link>
        </>
      )}
      {shopping && (
        <button className="remove" disabled={busy} onClick={remove}>
          Xóa kế hoạch
        </button>
      )}
    </section>
  );
}
export default function Kitchen() {
  const shopping = useLocation().pathname === "/mua-sam",
    [params] = useSearchParams(),
    id = Number(params.get("id")),
    [search, set] = useState("");
  const { date } = useSpace(),
    catalog = useData<{ recipes: Recipe[] }>(
      "recommendations/cook-home/catalog?date=" + date,
    ),
    plans = useData<Plan[]>("kitchen");
  if (plans.error || catalog.error)
    return <ErrorBox error={plans.error || catalog.error} />;
  if (!plans.data || !catalog.data) return <Loading />;
  if (shopping)
    return (
      <div className="flow">
        <Link to="/nau-an" className="subtle">
          <ChefHat />
          Chọn thêm công thức
        </Link>
        {plans.data.length ? (
          plans.data.map((p) => (
            <Editor key={p.recipeId + "-" + p.revision} initial={p} shopping />
          ))
        ) : (
          <Empty>Lưu một kế hoạch nấu ăn để tạo danh sách mua sắm.</Empty>
        )}
      </div>
    );
  const rows = catalog.data.recipes.filter((r) =>
    r.title.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <div className="columns">
      <div className="flow">
        <div className="field">
          <Search />
          <input
            aria-label="Tìm công thức"
            placeholder="Tìm công thức…"
            value={search}
            onChange={(e) => set(e.target.value)}
          />
        </div>
        <section className="panel compact">
          {!rows.length ? (
            <Empty>Không tìm thấy công thức.</Empty>
          ) : (
            rows.map((r) => (
              <Link
                key={r.recipeId}
                className="listLine"
                to={"?id=" + r.recipeId}
              >
                <div>
                  <b>{r.title}</b>
                  <small>
                    {r.ingredientCount} nguyên liệu · {r.stepCount} bước
                  </small>
                </div>
                <ChevronRight />
              </Link>
            ))
          )}
        </section>
      </div>
      <div className="flow recipe">
        {id ? (
          <Editor
            initial={
              plans.data.find((p) => p.recipeId === id) || {
                recipeId: id,
                people: 2,
                pantry: [],
                checked: [],
                revision: 0,
              }
            }
            shopping={false}
          />
        ) : (
          <section className="panel flow">
            <img className="cover" alt="Mâm cơm gia đình" src="/family.png" />
            <h2>Bếp nhà bạn</h2>
            <p>
              Chọn công thức để tính nguyên liệu và lập danh sách mua. Hãy kiểm
              tra dị ứng trước khi nấu.
            </p>
            <Link className="secondary" to="/mua-sam">
              Danh sách mua sắm
            </Link>
          </section>
        )}
      </div>
    </div>
  );
}
