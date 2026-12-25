// Reports.jsx

import "../styles/Reports.css";
import restaurantIcon from "../assets/restaurant/restaurant.svg";
import userSVG from "../assets/restaurant/user.svg";
import RevenueBarChart from "../components/Reports/RevenueBarChart";
import StaffManager from "../components/Reports/StaffManager";
import ItemManager from "../components/Reports/ItemManager";
import * as api from "../api/admin";
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router";

const MONTHS = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];

export default function Reports() {
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user")) ?? {};
  const fname = user.fname ?? "Misafir";
  const lname = user.lname ?? "Misafir";
  const now = new Date();

  const [tab, setTab] = useState("reports");
  const [error, setError] = useState("");
  const [period, setPeriod] = useState("daily");
  const [revenue, setRevenue] = useState([]);
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [awards, setAwards] = useState([]);
  const [topLimit, setTopLimit] = useState(5);
  const [topItems, setTopItems] = useState([]);
  const [dutyFilter, setDutyFilter] = useState("");
  const [staff, setStaff] = useState([]);
  const [items, setItems] = useState([]);

  const loadReports = useCallback(() => {
    api.getRevenueReport(period).then(setRevenue).catch((e) => setError(e.message));
  }, [period]);

  const loadAwards = useCallback(() => {
    api.getStaffOfMonth(year, month).then(setAwards).catch((e) => setError(e.message));
  }, [year, month]);

  const loadTop = useCallback(() => {
    api.getTopItems(topLimit).then(setTopItems).catch((e) => setError(e.message));
  }, [topLimit]);

  const loadStaff = useCallback(() => {
    api.getStaffList(dutyFilter).then(setStaff).catch((e) => setError(e.message));
  }, [dutyFilter]);

  const loadItems = useCallback(() => {
    api.getAdminItems().then(setItems).catch((e) => setError(e.message));
  }, []);

  useEffect(() => { loadReports(); }, [loadReports]);
  useEffect(() => { loadAwards(); }, [loadAwards]);
  useEffect(() => { loadTop(); }, [loadTop]);
  useEffect(() => { loadStaff(); }, [loadStaff]);
  useEffect(() => { loadItems(); }, [loadItems]);

  async function act(fn, refresh) {
    setError("");
    try {
      await fn();
      await refresh();
      return true;
    } catch (e) {
      setError(e.message);
      return false;
    }
  }

  const waiter = awards.find((a) => a.duty === "Waiter");
  const cook = awards.find((a) => a.duty === "Cook");

  return (
    <div className="reportsPage">
      <nav className="reportsNav">
        <div className="resApp">
          <img className="navIcon" src={restaurantIcon} alt="Restaurant Icon" />
          <h1 className="waiter-brand-name">TableFlow</h1>
        </div>
        <div className="userDetails">
          <button
            type="button"
            className="waiter-logout"
            onClick={() => { localStorage.removeItem("user"); navigate("/login"); }}
            title="Çıkış yap"
            aria-label={`${fname}, çıkış yap`}
          >
            <img src={userSVG} alt="" />
            <span>{fname} {lname}</span>
            <span className="waiter-logout-hint">Çıkış</span>
          </button>
        </div>
      </nav>

      <div className="reportsTabs">
        {[["reports", "Raporlar"], ["staff", "Personel & Maaş"], ["items", "Ürün & Stok"]].map(([k, label]) => (
          <button key={k} type="button" className={`tabBtn ${tab === k ? "active" : ""}`} onClick={() => { setError(""); setTab(k); }}>
            {label}
          </button>
        ))}
      </div>

      <main className="reportsMain">
        {error && <p className="reportsError" role="alert">{error}</p>}

        {tab === "reports" && (
          <div className="reportsGrid">
            <RevenueBarChart period={period} onPeriodChange={setPeriod} data={revenue} />

            <div className="twoColGrid">
              <section className="adminCard">
                <div className="cardHeader">
                  <h2>Ayın Garsonu & Şefi</h2>
                  <div className="inlineForm">
                    <select value={month} onChange={(e) => setMonth(Number(e.target.value))}>
                      {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
                    </select>
                    <input type="number" className="yearInput" value={year} onChange={(e) => setYear(Number(e.target.value))} />
                  </div>
                </div>
                <div className="awardsGrid">
                  {[["Ayın Garsonu", waiter], ["Ayın Şefi", cook]].map(([title, person]) => (
                    <div key={title} className="awardBox">
                      <span className="badge role-Manager">{title}</span>
                      {person ? (
                        <>
                          <h3>{person.fname} {person.lname}</h3>
                          <p>@{person.username} · <strong>{person.siparis_sayisi}</strong> sipariş · <strong>{person.toplam_ciro.toLocaleString("tr-TR")} ₺</strong></p>
                        </>
                      ) : <p className="muted">Bu ayda kayıt yok.</p>}
                    </div>
                  ))}
                </div>
              </section>

              <section className="adminCard">
                <div className="cardHeader">
                  <h2>En Çok Satan Ürünler</h2>
                  <div className="pillGroup">
                    {[5, 10].map((l) => (
                      <button key={l} type="button" className={`pillBtn ${topLimit === l ? "active" : ""}`} onClick={() => setTopLimit(l)}>Top {l}</button>
                    ))}
                  </div>
                </div>
                <ul className="topList">
                  {topItems.length === 0 ? <li className="muted">Ödenmiş sipariş bulunamadı.</li> : topItems.map((t, i) => (
                    <li key={t.item_id}>
                      <span><strong>#{i + 1} {t.item_name}</strong> ({t.category || "—"})</span>
                      <span><strong>{t.toplam_adet}</strong> adet · {t.toplam_gelir.toLocaleString("tr-TR")} ₺</span>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          </div>
        )}

        {tab === "staff" && (
          <StaffManager
            staff={staff}
            dutyFilter={dutyFilter}
            onDutyFilterChange={setDutyFilter}
            onSave={(id, body) => act(() => (id ? api.updateStaff(id, body) : api.createStaff(body)), loadStaff)}
            onSalary={(id, salary) => act(() => api.updateStaffSalary(id, salary), loadStaff)}
            onRoleSalary={(duty, salary) => act(() => api.updateRoleSalary(duty, salary), loadStaff)}
            onDelete={(id) => act(() => api.deleteStaff(id), loadStaff)}
          />
        )}

        {tab === "items" && (
          <ItemManager
            items={items}
            onSave={(id, body) => act(() => (id ? api.updateItem(id, body) : api.createItem(body)), loadItems)}
            onStock={(id, amount, mode) => act(() => api.updateItemStock(id, amount, mode), loadItems)}
            onDelete={(id) => act(() => api.deleteItem(id), loadItems)}
          />
        )}
      </main>
    </div>
  );
}
