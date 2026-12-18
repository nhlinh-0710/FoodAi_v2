import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  X,
  AlertCircle,
  Leaf,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  type Account,
  type Daily,
  message,
  number,
  pic,
  type Rec,
  quality,
} from "./api";
export const Workspace = createContext<{
  me: Account;
  day: Daily;
  date: string;
  change: (d: string) => void;
  notify: (s: string) => void;
} | null>(null);
export const useSpace = () => useContext(Workspace)!;
export function Logo() {
  return (
    <span className="logo">
      <img width={40} height={40} src="/mark.svg" alt="" />
      Food<span>AI</span>
    </span>
  );
}
export function ErrorBox({ error }: { error: unknown }) {
  return error ? (
    <div className="error" role="alert">
      <AlertCircle size={18} />
      {message(error)}
    </div>
  ) : null;
}
export function Loading() {
  return (
    <div role="status" className="loading">
      Đang tải…
    </div>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="empty">
      <Leaf size={25} />
      {children}
    </div>
  );
}
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="between">
        <h2>{title}</h2>
        <button className="icon" aria-label="Đóng" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function shift(date: string, amount: number) {
  const d = new Date(date + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + amount);
  return d.toISOString().slice(0, 10);
}
export function DayPicker() {
  const { date, day, change } = useSpace();
  return (
    <div className="dateControl">
      <button aria-label="Ngày trước" onClick={() => change(shift(date, -1))}>
        <ChevronLeft />
      </button>
      <label>
        <CalendarDays size={17} />
        {day.isToday ? "Hôm nay, " : ""}
        {date.split("-").reverse().join("/")}
        <input
          type="date"
          aria-label="Ngày xem"
          value={date}
          onChange={(e) => e.target.value && change(e.target.value)}
          onClick={(e) => e.currentTarget.showPicker?.()}
        />
      </label>
      <button aria-label="Ngày sau" onClick={() => change(shift(date, 1))}>
        <ChevronRight />
      </button>
    </div>
  );
}
export function Suggestion({
  r,
  places = false,
}: {
  r: Rec;
  places?: boolean;
}) {
  return (
    <Link
      className="food"
      to={
        places
          ? "/ban-do?q=" +
            encodeURIComponent(r.placeSearchKeyword || r.variantNameVi)
          : "/quet?food=" +
            r.foodId +
            "&variant=" +
            r.variantId +
            "&portion=" +
            r.portionKey
      }
    >
      <img src={pic(r.foodId)} alt="" />
      <div className="foodText">
        <small>
          {quality(r.dataQuality)} · {number(r.portionGrams)} g
        </small>
        <h3>{r.variantNameVi}</h3>
        <div className="between">
          <b>{number(r.caloriesKcal)} kcal</b>
          <ArrowRight size={18} />
        </div>
      </div>
    </Link>
  );
}
export function useSubmit() {
  const [error, setError] = useState<unknown>(),
    [busy, setBusy] = useState(false),
    lock = useRef(false);
  const run = async (fn: () => Promise<void>) => {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(e);
    } finally {
      setBusy(false);
      lock.current = false;
    }
  };
  return { error, busy, run, setError };
}
