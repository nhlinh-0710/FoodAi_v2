import { useSearchParams } from "react-router-dom";
import { useState, useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Navigation, MapPin, LocateFixed, Search } from "lucide-react";
import { request } from "./api";
import { ErrorBox, Empty, useSubmit } from "./ui";
type Place = {
  id: string;
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  matchLabelVi: string;
  matchDisclaimer: string;
  directionsUrl: string;
  distanceMeters: number;
};
type Result = {
  places: Place[];
  searchCenter: { latitude: number; longitude: number; label: string };
  disclaimer: string;
  providerLabel: string;
};
function MapView({
  result,
  active,
  choose,
}: {
  result: Result;
  active: string;
  choose: (id: string) => void;
}) {
  const div = useRef<HTMLDivElement>(null),
    mapRef = useRef<L.Map | null>(null),
    [failed, fail] = useState(false);
  useEffect(() => {
    const map = L.map(div.current!).setView(
      [result.searchCenter.latitude, result.searchCenter.longitude],
      14,
    );
    mapRef.current = map;
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution:
        '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
    })
      .on("tileerror", () => fail(true))
      .addTo(map);
    const markers = result.places.map((p, i) => {
      const mark = L.marker([p.latitude, p.longitude], {
        title: p.name,
        icon: L.divIcon({
          className: "pin",
          html: String(i + 1),
          iconSize: [32, 32],
        }),
      }).addTo(map);
      const pin = mark.getElement();
      pin?.setAttribute("aria-label", String(i + 1) + ". " + p.name);
      pin?.addEventListener("keydown", (event) => {
        if ((event.key === "Enter" || event.key === " ") && !event.repeat) {
          event.preventDefault();
          event.stopPropagation();
          mark.fire("click");
        }
      });
      mark.on("click", () => {
        choose(p.id);
        document
          .getElementById("place-" + p.id)
          ?.scrollIntoView({ block: "nearest" });
      });
      return mark;
    });
    if (markers.length)
      map.fitBounds(L.featureGroup(markers).getBounds().pad(0.15), {
        maxZoom: 16,
      });
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [result, choose]);
  useEffect(() => {
    const p = result.places.find((p) => p.id === active);
    if (!p) return;
    mapRef.current?.panTo([p.latitude, p.longitude]);
    div.current
      ?.querySelectorAll(".pin")
      .forEach((el, i) =>
        el.classList.toggle("on", result.places[i].id === active),
      );
  }, [active, result]);
  return (
    <div>
      {failed && (
        <p role="status">
          Không tải được lớp bản đồ. Bạn vẫn có thể xem danh sách.
        </p>
      )}
      <div ref={div} className="map" />
    </div>
  );
}
export default function Places() {
  const [params] = useSearchParams(),
    [query, q] = useState(params.get("q") || ""),
    [area, set] = useState(""),
    [result, show] = useState<Result>(),
    [active, choose] = useState(""),
    [geo, locate] = useState(false),
    { run, error, busy } = useSubmit();
  useEffect(() => {
    if (geo) {
      const t = setTimeout(() => {
        show(undefined);
        locate(false);
      }, 300000);
      return () => clearTimeout(t);
    }
  }, [geo]);
  const search = (browser = false) =>
    void run(async () => {
      show(undefined);
      choose("");
      locate(false);
      if (browser && !navigator.geolocation)
        throw Error("Trình duyệt không hỗ trợ vị trí. Hãy nhập khu vực.");
      const pos = browser
        ? await new Promise<GeolocationPosition>((resolve, reject) =>
            navigator.geolocation?.getCurrentPosition(
              resolve,
              () => reject(Error("Không lấy được vị trí. Hãy nhập khu vực.")),
              { timeout: 10000, maximumAge: 0 },
            ),
          )
        : null;
      const result = await request<Result>("locations/search", {
        query,
        dishQuery: query,
        area: pos ? null : area,
        latitude: pos?.coords.latitude,
        longitude: pos?.coords.longitude,
        consent: !!pos,
        radiusMeters: 3000,
        limit: 15,
      });
      locate(browser);
      show(result);
    });
  return (
    <div className="flow">
      <form
        className="panel flow"
        onSubmit={(e) => {
          e.preventDefault();
          search();
        }}
      >
        <div className="inputs">
          <label>
            Món ăn hoặc loại quán
            <input
              placeholder="Ví dụ phở bò"
              value={query}
              onChange={(e) => q(e.target.value)}
              maxLength={100}
              required
            />
          </label>
          <label>
            Khu vực
            <input
              placeholder="Hải Châu, Đà Nẵng"
              value={area}
              onChange={(e) => set(e.target.value)}
              required
            />
          </label>
        </div>
        <div className="toolbar">
          <button disabled={busy} className="primary">
            <Search />
            {busy ? "Đang tìm…" : "Tìm quán"}
          </button>
          <button
            className="secondary"
            type="button"
            disabled={busy || !query.trim()}
            onClick={() => search(true)}
          >
            <LocateFixed />
            Dùng vị trí của tôi
          </button>
          {geo && (
            <button
              type="button"
              onClick={() => {
                show(undefined);
                locate(false);
              }}
            >
              Xóa vị trí
            </button>
          )}
        </div>
        <small>
          Vị trí được dùng để tìm quán và tải bản đồ OpenStreetMap. Kết quả định
          vị được xóa sau 5 phút. Dữ liệu © OpenStreetMap contributors.
        </small>
      </form>
      <ErrorBox error={error} />
      {result ? (
        <>
          <p>
            {result.providerLabel} · {result.disclaimer}
          </p>
          <div className="columns mapGrid">
            <div className="placeList flow">
              {result.places.map((p, i) => (
                <article
                  key={p.id}
                  id={"place-" + p.id}
                  className={"panel flow " + (p.id === active ? "active" : "")}
                >
                  <button onClick={() => choose(p.id)}>
                    {i + 1}. {p.name}
                  </button>
                  <small>
                    {p.address} · {p.distanceMeters} m
                  </small>
                  <div>{p.matchLabelVi}</div>
                  <small>{p.matchDisclaimer}</small>
                  <a
                    className="subtle"
                    href={
                      "https://www.google.com/maps/dir/?api=1&destination=" +
                      p.latitude +
                      "," +
                      p.longitude
                    }
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Navigation />
                    Chỉ đường
                  </a>
                </article>
              ))}
              {!result.places.length && (
                <Empty>Không tìm được quán trong khu vực.</Empty>
              )}
            </div>
            <MapView result={result} active={active} choose={choose} />
          </div>
        </>
      ) : (
        !error && (
          <div className="empty">
            <MapPin />
            Nhập địa điểm hoặc cho phép định vị để tìm quán gần bạn.
          </div>
        )
      )}
    </div>
  );
}
