import { useState, useEffect, useRef, lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import {
  BrowserRouter,
  NavLink,
  Link,
  Routes,
  Route,
  Navigate,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  LayoutDashboard,
  BookOpen,
  ScanLine,
  ChefHat,
  ShoppingBasket,
  MapPin,
  MessageCircle,
  Compass,
  Utensils,
  Shuffle,
  Salad,
  Menu,
  X,
  LogOut,
  ArrowRight,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  UserRound,
  Users,
  Layers3,
  Scale,
  ChartNoAxesColumn,
  Coins,
  Activity,
  ClipboardList,
  FileCheck2,
  History,
  MessagesSquare,
  Leaf,
  ChevronRight,
  Target,
} from "lucide-react";
import {
  account,
  request,
  cache,
  token,
  setSession,
  type Account,
  type Daily,
} from "./api";
import { Workspace, ErrorBox, Logo, Loading, DayPicker, useSubmit } from "./ui";
import { Dashboard } from "./dashboard";
import "./tokens.css";
import "./style.css";
const Scan = lazy(() => import("./scan")),
  Admin = lazy(() => import("./admin")),
  Tools = lazy(() => import("./tools")),
  Kitchen = lazy(() => import("./kitchen")),
  Places = lazy(() => import("./places"));
const userNav = [
  [
    "Theo dõi",
    [
      ["", "Tổng quan", LayoutDashboard],
      ["nhat-ky", "Nhật ký", BookOpen],
      ["muc-tieu", "Mục tiêu", Target],
    ],
  ],
  [
    "Bữa ăn",
    [
      ["goi-y", "Gợi ý món ăn", Salad],
      ["an-ngoai", "Ăn ngoài", Utensils],
      ["nau-an", "Nấu tại nhà", ChefHat],
      ["mua-sam", "Mua sắm", ShoppingBasket],
    ],
  ],
  [
    "Khám phá",
    [
      ["kham-pha", "Thực đơn", Compass],
      ["gacha", "Food Gacha", Shuffle],
      ["ban-do", "Bản đồ", MapPin],
      ["tro-ly", "Trợ lý FoodAI", MessageCircle],
    ],
  ],
] as const;
const adminNav = [
  [
    "Quản lý",
    [
      ["admin", "Tổng quan", LayoutDashboard],
      ["admin/users", "Người dùng", Users],
      ["admin/foods", "Món ăn", Utensils],
      ["admin/variants", "Biến thể", Layers3],
      ["admin/portions", "Khẩu phần", Scale],
      ["admin/recipes", "Công thức", ChefHat],
      ["admin/prices", "Giá tham khảo", Coins],
    ],
  ],
  [
    "Dữ liệu",
    [
      ["admin/reviews", "Xét duyệt thay đổi", FileCheck2],
      ["admin/sources", "Nguồn dinh dưỡng", Leaf],
      ["admin/quality", "Chất lượng", ChartNoAxesColumn],
      ["admin/recognition-feedback", "Phản hồi AI", MessagesSquare],
      ["admin/locations", "Địa điểm", MapPin],
    ],
  ],
  [
    "Hệ thống",
    [
      ["admin/audit-logs", "Kiểm toán", ClipboardList],
      ["admin/history", "Lịch sử", History],
      ["admin/system-health", "Trạng thái", Activity],
    ],
  ],
] as const;
function Login() {
  const [reg, setReg] = useState(false),
    [visible, setVisible] = useState(false),
    [photo, setPhoto] = useState(0);
  const { busy, run, error, setError } = useSubmit();
  const slides = [
    ["/food/18.jpg", "Phở bò"],
    ["/food/12.jpg", "Cơm tấm"],
    ["/food/15.jpg", "Gỏi cuốn"],
  ];
  const nav = useNavigate();
  return (
    <main className="login">
      <div className="authSide">
        <Logo />
        <form
          className="auth"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget),
              email = String(f.get("email")).trim().toLowerCase(),
              password = String(f.get("password"));
            void run(async () => {
              if (reg) {
                if (new TextEncoder().encode(password).length > 72)
                  throw Error("Mật khẩu tối đa 72 byte UTF-8.");
                await request("auth/register", {
                  email,
                  password,
                  fullName: f.get("name"),
                });
                setReg(false);
              }
              const result = await request<{ accessToken: string }>(
                "auth/login",
                { email, password },
              );
              setSession(result.accessToken);
              nav("/", { replace: true });
            });
          }}
        >
          <h1>{reg ? "Tạo tài khoản" : "Chào mừng trở lại"}</h1>
          <p>
            {reg
              ? "Bắt đầu nhật ký dinh dưỡng của riêng bạn."
              : "Đăng nhập để tiếp tục theo dõi bữa ăn của bạn."}
          </p>
          {reg && (
            <label>
              Họ và tên
              <div className="field">
                <UserRound />
                <input
                  required
                  maxLength={150}
                  name="name"
                  autoComplete="name"
                  placeholder="Nhập họ và tên"
                />
              </div>
            </label>
          )}
          <label>
            Email
            <div className="field">
              <Mail />
              <input
                type="email"
                required
                maxLength={190}
                name="email"
                placeholder="ban@example.com"
                autoComplete="email"
              />
            </div>
          </label>
          <label>
            Mật khẩu
            <div className="field">
              <LockKeyhole />
              <input
                required
                type={visible ? "text" : "password"}
                name="password"
                autoComplete={reg ? "new-password" : "current-password"}
                minLength={8}
                maxLength={72}
                pattern={reg ? "(?=.*[a-zA-Z])(?=.*[0-9]).{8,72}" : undefined}
                placeholder="Nhập mật khẩu"
              />
              <button
                type="button"
                aria-label={visible ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                onClick={() => setVisible(!visible)}
              >
                {visible ? <EyeOff /> : <Eye />}
              </button>
            </div>
            {reg && (
              <small>Ít nhất 8 ký tự, có chữ và số. Tối đa 72 byte.</small>
            )}
          </label>
          <ErrorBox error={error} />
          <button disabled={busy} className="primary">
            {busy ? "Đang xử lý…" : reg ? "Đăng ký" : "Đăng nhập"}
            <ArrowRight />
          </button>
          <div className="switch">
            {reg ? "Đã có tài khoản?" : "Chưa có tài khoản?"}{" "}
            <button
              disabled={busy}
              type="button"
              onClick={() => {
                setReg(!reg);
                setError(null);
                setVisible(false);
              }}
            >
              {reg ? "Đăng nhập" : "Đăng ký ngay"}
            </button>
          </div>
        </form>
        <div className="fine">
          FoodAI 2.0 <span>·</span>{" "}
          <a href="/credits.txt" target="_blank" rel="noreferrer">
            Nguồn dữ liệu và hình ảnh
          </a>
        </div>
      </div>
      <section className="authPhoto" aria-label="Món Việt trong danh mục">
        <img src={slides[photo][0]} alt={slides[photo][1]} />
        <div className="frame">
          <i />
          <i />
          <i />
          <i />
        </div>
        <div className="photoFoot">
          <div>
            <span>Món Việt trong danh mục</span>
            <h2>{slides[photo][1]}</h2>
          </div>
          <div className="row">
            {slides.map(([url, name], i) => (
              <button
                className={i === photo ? "selected" : ""}
                key={url}
                onClick={() => setPhoto(i)}
                aria-label={name}
              >
                <img src={url} alt="" />
              </button>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
function Shell({ me }: { me: Account }) {
  const admin = me.user.role === "ADMIN",
    groups = admin ? adminNav : userNav;
  const loc = useLocation(),
    path = loc.pathname.slice(1),
    [open, menu] = useState(false),
    [selected, change] = useState(""),
    [toast, notify] = useState("");
  const { busy, run, error } = useSubmit();
  const summary = useQuery({
    queryKey: ["day", selected],
    queryFn: ({ signal }) =>
      request<Daily>(
        "diary/daily-summary" + (selected ? "?date=" + selected : ""),
        undefined,
        "GET",
        {},
        signal,
      ),
    enabled: !admin,
    refetchInterval: 60000,
  });
  const day = summary.data;
  const opener = useRef<HTMLButtonElement>(null);
  const sidebar = useRef<HTMLElement>(null);
  useEffect(() => {
    menu(false);
    window.scrollTo(0, 0);
  }, [loc]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => notify(""), 3000);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    if (!open) return;
    const panel = sidebar.current!;
    const trigger = opener.current!;
    const wide = window.matchMedia("(min-width: 1101px)");
    const onResize = () => {
      if (wide.matches) menu(false);
    };
    const keydown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        menu(false);
        return;
      }
      if (e.key !== "Tab") return;
      const list = panel.querySelectorAll<HTMLElement>(
        "a[href],button:not(:disabled)",
      );
      const first = list[0],
        last = list[list.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    panel.querySelector<HTMLButtonElement>("button.mobile")?.focus();
    panel.addEventListener("keydown", keydown);
    wide.addEventListener("change", onResize);
    return () => {
      panel.removeEventListener("keydown", keydown);
      wide.removeEventListener("change", onResize);
      if (!wide.matches) trigger.focus({ preventScroll: true });
    };
  }, [open]);
  const name = me.user.fullName,
    initials = name
      .split(/\s+/)
      .slice(-2)
      .map((s) => s[0])
      .join("")
      .toUpperCase();
  let title =
    path === "quet"
      ? "Quét món AI"
      : path === "ho-so"
        ? "Hồ sơ và cài đặt"
        : "";
  for (const [, links] of groups)
    for (const [route, label] of links) if (route === path) title = label;
  return (
    <div className={"app " + (admin ? "isAdmin" : "")}>
      {open && (
        <button
          aria-hidden="true"
          tabIndex={-1}
          className="scrim"
          onClick={() => menu(false)}
        />
      )}
      <aside
        id="workspace-nav"
        ref={sidebar}
        className={open ? "opened" : ""}
        role={open ? "dialog" : undefined}
        aria-modal={open || undefined}
        aria-label="Điều hướng"
      >
        <div className="between">
          <Link to={admin ? "/admin" : "/"}>
            <Logo />
          </Link>
          <button
            className="mobile"
            aria-label="Đóng"
            onClick={() => menu(false)}
          >
            <X />
          </button>
        </div>
        {admin ? (
          <div className="adminLabel">Quản trị hệ thống</div>
        ) : (
          <Link className="scanCta" to="/quet">
            <ScanLine />
            Quét món AI
          </Link>
        )}
        <nav aria-label="Chức năng">
          {groups.map(([group, links]) => (
            <div key={group}>
              <small>{group}</small>
              {links.map(([route, label, Icon]) => (
                <NavLink key={route} to={"/" + route} end>
                  <Icon />
                  {label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="sideBottom">
          {admin ? (
            <span className="row">
              <span className="avatar">{initials}</span>Quản trị viên
            </span>
          ) : (
            <Link to="/ho-so" className="profileLink">
              <span className="avatar">{initials}</span>
              <div>
                {name}
                <small>Hồ sơ cá nhân</small>
              </div>
              <ChevronRight />
            </Link>
          )}
          <button
            disabled={busy}
            className="logout"
            aria-label="Đăng xuất"
            title="Đăng xuất"
            onClick={() =>
              void run(async () => {
                await request("session/logout", {}, "POST");
                setSession();
              })
            }
          >
            <LogOut />
          </button>
        </div>
        <ErrorBox error={error} />
      </aside>
      <main className="main" inert={open}>
        <div className="mobileTop">
          <button
            ref={opener}
            aria-controls="workspace-nav"
            aria-expanded={open}
            aria-label="Mở điều hướng"
            onClick={() => menu(true)}
          >
            <Menu />
          </button>
          <Logo />
          {!admin ? (
            <Link aria-label="Quét món AI" to="/quet">
              <ScanLine />
            </Link>
          ) : (
            <span className="avatar">{initials}</span>
          )}
        </div>
        {toast && (
          <div role="status" className="toast">
            {toast}
          </div>
        )}
        <Suspense fallback={<Loading />}>
          {admin ? (
            <>
              <header>
                <h1>{title}</h1>
                <small>Quản trị viên</small>
              </header>
              <Routes>
                <Route path="/admin/:section?" element={<Admin key={path} />} />
                <Route path="*" element={<Navigate to="/admin" replace />} />
              </Routes>
            </>
          ) : day ? (
            <Workspace.Provider
              value={{ day, date: day.effectiveDate, change, me, notify }}
            >
              <header>
                <div>
                  <h1>
                    {path ? title : "Xin chào, " + name.split(" ").at(-1)}
                    {!path && <Leaf className="sprig" />}
                  </h1>
                  {!path && <p>Cùng xem dinh dưỡng trong ngày của bạn.</p>}
                </div>
                <DayPicker />
              </header>
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/nhat-ky" element={<Dashboard diary />} />
                <Route path="/quet" element={<Scan key={loc.key} />} />
                {["nau-an", "mua-sam"].map((r) => (
                  <Route
                    key={r}
                    path={"/" + r}
                    element={<Kitchen key={loc.key} />}
                  />
                ))}
                <Route path="/ban-do" element={<Places />} />
                {[
                  "ho-so",
                  "muc-tieu",
                  "goi-y",
                  "an-ngoai",
                  "gacha",
                  "kham-pha",
                  "tro-ly",
                ].map((r) => (
                  <Route
                    key={r}
                    path={"/" + r}
                    element={<Tools key={r + day.effectiveDate} />}
                  />
                ))}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Workspace.Provider>
          ) : summary.isError ? (
            <>
              <ErrorBox error={summary.error} />
              <button onClick={() => void summary.refetch()}>Thử lại</button>
            </>
          ) : (
            <Loading />
          )}
        </Suspense>
      </main>
    </div>
  );
}
function Root() {
  const [session, set] = useState(token);
  useEffect(() => {
    const handler = () => set(token());
    window.addEventListener("auth-change", handler);
    return () => window.removeEventListener("auth-change", handler);
  }, []);
  const me = useQuery({
    queryKey: ["me"],
    enabled: !!session,
    queryFn: async ({ signal }) =>
      account.parse(await request("me", undefined, "GET", {}, signal)),
  });
  if (!session) return <Login />;
  if (me.isError)
    return (
      <main className="panel">
        <ErrorBox error={me.error} />
        <button onClick={() => void me.refetch()}>Thử lại</button>
        <button onClick={() => setSession()}>Thoát trên thiết bị</button>
      </main>
    );
  return me.data ? <Shell key={me.data.user.id} me={me.data} /> : <Loading />;
}
createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={cache}>
    <BrowserRouter>
      <Root />
    </BrowserRouter>
  </QueryClientProvider>,
);
