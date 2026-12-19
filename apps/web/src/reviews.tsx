import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  Coins,
  FileCheck2,
  Leaf,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  ArrowRight,
} from "lucide-react";
import { refresh, request, useData } from "./api";
import { ErrorBox, Empty, Loading, Modal, useSubmit } from "./ui";
import "./reviews.css";

const root = "admin/governance/";
const names = {
  recipes: "Công thức",
  prices: "Giá tham khảo",
  sources: "Nguồn dinh dưỡng",
};
const icons = { recipes: BookOpen, prices: Coins, sources: Leaf };
const stateNames = {
  PENDING: "Chờ duyệt",
  APPROVED: "Đã duyệt",
  REJECTED: "Đã từ chối",
  WITHDRAWN: "Đã rút",
};
const fieldNames: Record<string, string> = {
  title: "Tên công thức",
  steps: "Các bước nấu",
  lower: "Giá thấp nhất",
  reference: "Giá tham khảo",
  upper: "Giá cao nhất",
  nutritionSource: "Nguồn dinh dưỡng",
};
type Kind = keyof typeof names;
type State = keyof typeof stateNames;
type Decision = Exclude<State, "PENDING">;
type Fields = Record<string, string | number | string[] | null>;
type Target = { kind: Kind; name: string; version: string; values: Fields };
type Review = {
  kind: Kind;
  name: string;
  version: string;
  state: State;
  id: number;
  targetId: number;
  authorId: number;
  mine: boolean;
  reviewerId?: number;
  reason: string;
  decisionNote?: string;
  createdAt: string;
  decidedAt?: string;
  oldValues: Fields;
  changes: Fields;
};
const format = (x: Fields[string]) =>
  typeof x === "number"
    ? x.toLocaleString("vi-VN") + " đ"
    : Array.isArray(x)
      ? x.map((v, i) => i + 1 + ". " + v).join("\n")
      : x || "Chưa có";
const headers = (version: string, key: string) => ({
  "If-Match": '"' + version + '"',
  "Idempotency-Key": key,
});
const stamp = (date: string) =>
  new Date(date).toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
function Comparison({ before, after }: { before: Fields; after: Fields }) {
  return (
    <div className="changes">
      {Object.entries(after).map(([field, value]) =>
        JSON.stringify(value) === JSON.stringify(before[field]) ? null : (
          <section key={field}>
            <b>{fieldNames[field]}</b>
            <div className="oldValue">
              <small>Hiện tại khi gửi</small>
              {format(before[field])}
            </div>
            <div className="newValue">
              <small>Đề xuất</small>
              {format(value)}
            </div>
          </section>
        ),
      )}
    </div>
  );
}
function Editor({
  data,
  path,
  close,
}: {
  data: Target;
  path: string;
  close: (id?: number) => void;
}) {
  // The original values and If-Match must remain paired even if a different tab refreshes the cache.
  const [base] = useState(data);
  const [draft, setDraft] = useState<{
    changes: Fields;
    reason: string;
    key: string;
  }>();
  const { run, busy, error, setError } = useSubmit();
  function preview(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const changes: Fields = {};
    for (const f of Object.keys(base.values)) {
      const value = String(form.get(f)).trim();
      changes[f] =
        f === "steps"
          ? value
              .split(/\r?\n/)
              .map((s) => s.trim())
              .filter(Boolean)
          : base.kind === "prices"
            ? Number(value)
            : value;
    }
    if (JSON.stringify(base.values) === JSON.stringify(changes)) {
      setError(Error("Hãy thay đổi ít nhất một giá trị."));
      return;
    }
    if (base.kind === "prices") {
      const { lower, upper, reference } = changes;
      if (
        Number(lower) > Number(upper) ||
        (reference != null &&
          (Number(reference) < Number(lower) ||
            Number(reference) > Number(upper)))
      ) {
        setError(
          Error(
            "Kiểm tra thứ tự giá thấp nhất, giá tham khảo và giá cao nhất.",
          ),
        );
        return;
      }
    }
    setError(null);
    setDraft({
      changes,
      reason: String(form.get("reason")).trim(),
      key: crypto.randomUUID(),
    });
  }
  return (
    <Modal
      title={draft ? "Kiểm tra đề xuất" : "Đề xuất chỉnh sửa"}
      close={() => {
        if (!busy) close();
      }}
    >
      <div className="flow reviewForm">
        <strong>{base.name}</strong>
        <form hidden={!!draft} onSubmit={preview}>
          {Object.entries(base.values).map(([field, value]) => (
            <label key={field}>
              {fieldNames[field]}
              {base.kind === "prices" ? " (đ)" : ""}
              {field === "steps" || field === "nutritionSource" ? (
                <textarea
                  name={field}
                  rows={field === "steps" ? 7 : 4}
                  maxLength={field === "steps" ? 32039 : 1000}
                  defaultValue={
                    Array.isArray(value)
                      ? value.join("\n")
                      : String(value ?? "")
                  }
                  required
                />
              ) : (
                <input
                  name={field}
                  type={base.kind === "prices" ? "number" : "text"}
                  min={1}
                  max={100000000}
                  step={1}
                  maxLength={180}
                  required
                  defaultValue={String(value ?? "")}
                />
              )}
              {field === "steps" && (
                <small>
                  Mỗi dòng một bước. Giữ nguyên nguyên liệu và số phần.
                </small>
              )}
            </label>
          ))}
          <label>
            Lý do và tài liệu đối chiếu
            <textarea
              name="reason"
              rows={3}
              required
              maxLength={500}
              placeholder="Nêu nguồn và căn cứ cần thay đổi"
            />
          </label>
          <button className="primary">Xem trước thay đổi</button>
        </form>
        {draft && (
          <>
            <Comparison before={base.values} after={draft.changes} />
            <div>
              <b>Lý do</b>
              <p>{draft.reason}</p>
            </div>
            <small>
              Chỉ cập nhật cho người dùng khi một quản trị viên khác phê duyệt.
            </small>
            <div className="toolbar">
              <button
                disabled={busy}
                onClick={() => {
                  setDraft(undefined);
                  setError(null);
                }}
              >
                Sửa lại
              </button>
              <button
                className="primary"
                disabled={busy}
                onClick={() =>
                  void run(async () => {
                    const saved = await request<{ id: number }>(
                      path + "/reviews",
                      { changes: draft.changes, reason: draft.reason },
                      "POST",
                      headers(base.version, draft.key),
                    );
                    await refresh();
                    close(saved.id);
                  })
                }
              >
                Gửi đề xuất
              </button>
            </div>
          </>
        )}
        <ErrorBox error={error} />
      </div>
    </Modal>
  );
}
export function Propose({
  section,
  id,
  close,
}: {
  section: string;
  id: number;
  close: (id?: number) => void;
}) {
  const path = root + "targets/" + section + "/" + id;
  const data = useData<Target>(path);
  if (data.data) return <Editor data={data.data} path={path} close={close} />;
  return (
    <Modal title="Đề xuất chỉnh sửa" close={() => close()}>
      {data.error ? <ErrorBox error={data.error} /> : <Loading />}
    </Modal>
  );
}

const actions = {
  APPROVED: "Phê duyệt",
  REJECTED: "Từ chối",
  WITHDRAWN: "Rút đề xuất",
};
function DecisionDialog({
  row,
  close,
}: {
  row: Review;
  close: (done?: Decision) => void;
}) {
  const [action, choose] = useState<Decision>();
  const [key] = useState(() => crypto.randomUUID());
  const { busy, error, run, setError } = useSubmit();
  const [note, setNote] = useState("");
  return (
    <Modal
      title={"Đề xuất #" + row.id}
      close={() => {
        if (!busy) close();
      }}
    >
      <div className="flow reviewForm">
        <div>
          <small>
            {names[row.kind]} #{row.targetId} · {stateNames[row.state]}
          </small>
          <h3>{row.name}</h3>
        </div>
        <Comparison before={row.oldValues} after={row.changes} />
        <div>
          <b>Lý do của người gửi</b>
          <p>{row.reason}</p>
          <small>
            Admin #{row.authorId} · {stamp(row.createdAt)}
          </small>
        </div>
        {row.state !== "PENDING" ? (
          <div className="tint">
            <b>{stateNames[row.state]}</b>
            <p>{row.decisionNote}</p>
            <small>
              Admin #{row.reviewerId} · {row.decidedAt && stamp(row.decidedAt)}
            </small>
          </div>
        ) : action ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void run(async () => {
                await request(
                  root + "reviews/" + row.id + "/decision",
                  { state: action, note: note.trim() },
                  "POST",
                  headers(row.version, key),
                );
                await refresh();
                close(action);
              });
            }}
          >
            <div className="notice">
              {action === "APPROVED"
                ? "Nội dung mới sẽ áp dụng cho người dùng ngay sau khi duyệt. Nhật ký đã lưu sẽ được giữ nguyên."
                : "Đề xuất sẽ đóng và dữ liệu đang sử dụng được giữ nguyên."}
            </div>
            <label>
              Ghi chú quyết định
              <textarea
                required
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={500}
              />
            </label>
            <div className="toolbar">
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  choose(undefined);
                  setError(null);
                }}
              >
                Quay lại
              </button>
              <button className="primary" disabled={busy || !note.trim()}>
                Xác nhận {actions[action].toLowerCase()}
              </button>
            </div>
            <ErrorBox error={error} />
          </form>
        ) : row.mine ? (
          <>
            <small>Cần một quản trị viên khác xét duyệt.</small>
            <button className="secondary" onClick={() => choose("WITHDRAWN")}>
              Rút đề xuất
            </button>
          </>
        ) : (
          <div className="toolbar">
            <button className="primary" onClick={() => choose("APPROVED")}>
              Phê duyệt
            </button>
            <button className="secondary" onClick={() => choose("REJECTED")}>
              Từ chối
            </button>
          </div>
        )}
      </div>
    </Modal>
  );
}

export function Reviews() {
  const [state, filter] = useState("PENDING"),
    [page, go] = useState(0),
    [selected, view] = useState<Review>(),
    [done, notice] = useState("");
  const list = useData<{ items: Review[]; total: number }>(
    root + "reviews?state=" + state + "&page=" + page,
    undefined,
    true,
    30000,
  );
  const pages = Math.max(1, Math.ceil((list.data?.total || 0) / 10));
  return (
    <section className="panel flow reviewList">
      <div className="between toolbar">
        <div>
          <h2>
            {list.data ? list.data.total + " đề xuất" : "Đề xuất danh mục"}
          </h2>
          <small>Đối chiếu nội dung và nguồn trước khi áp dụng thay đổi.</small>
        </div>
        <div className="toolbar">
          <select
            aria-label="Trạng thái đề xuất"
            value={state}
            onChange={(e) => {
              filter(e.target.value);
              go(0);
              notice("");
            }}
          >
            {Object.entries(stateNames).map(([key, v]) => (
              <option value={key} key={key}>
                {v}
              </option>
            ))}
            <option value="ALL">Tất cả</option>
          </select>
          <button
            className="icon"
            aria-label="Tải lại đề xuất"
            onClick={() => void list.refetch()}
          >
            <RefreshCw />
          </button>
        </div>
      </div>
      {done && (
        <div role="status" className="tint">
          {done}
        </div>
      )}
      {list.error ? (
        <ErrorBox error={list.error} />
      ) : !list.data ? (
        <Loading />
      ) : list.data.items.length ? (
        <div>
          {list.data.items.map((row) => {
            const Icon = icons[row.kind];
            return (
              <button
                key={row.id}
                className="reviewItem"
                onClick={() => {
                  view(row);
                  notice("");
                }}
              >
                <span className="reviewSymbol">
                  <Icon />
                </span>
                <span className="reviewText">
                  <small>
                    #{row.id} · {names[row.kind]} ·{" "}
                    {row.mine ? "Bạn gửi" : "Admin #" + row.authorId} ·{" "}
                    {stamp(row.createdAt)}
                  </small>
                  <strong>{row.name}</strong>
                  <small>{row.reason}</small>
                </span>
                <span
                  className={
                    "badge " +
                    (row.state === "PENDING"
                      ? "warn"
                      : row.state === "APPROVED"
                        ? ""
                        : "neutral")
                  }
                >
                  {stateNames[row.state]}
                </span>
                <ChevronRight />
              </button>
            );
          })}
        </div>
      ) : (
        <Empty>Không có đề xuất trong bộ lọc này.</Empty>
      )}
      {(page > 0 || pages > 1) && (
        <div className="row">
          <button
            className="icon"
            aria-label="Trang trước"
            disabled={page === 0}
            onClick={() => go(page - 1)}
          >
            <ChevronLeft />
          </button>
          {page + 1} / {pages}
          <button
            className="icon"
            aria-label="Trang kế"
            disabled={page + 1 >= pages}
            onClick={() => go(page + 1)}
          >
            <ChevronRight />
          </button>
        </div>
      )}
      <div className="toolbar">
        <small>Gửi đề xuất từ</small>
        {Object.entries(names).map(([kind, name]) => (
          <Link className="subtle" to={"/admin/" + kind} key={kind}>
            {name}
            <ArrowRight />
          </Link>
        ))}
      </div>
      {selected && (
        <DecisionDialog
          row={selected}
          close={(action) => {
            if (action) {
              notice(stateNames[action] + " đề xuất #" + selected.id + ".");
              if (
                state === "PENDING" &&
                list.data?.items.length === 1 &&
                page > 0
              )
                go(page - 1);
            }
            view(undefined);
          }}
        />
      )}
    </section>
  );
}

export function ReviewNotice({ id }: { id?: number }) {
  return (
    <div className="toolbar">
      <FileCheck2 />
      {id && <span role="status">Đã gửi đề xuất #{id}.</span>}
      <Link className="subtle" to="/admin/reviews">
        Xét duyệt thay đổi <ArrowRight />
      </Link>
    </div>
  );
}
