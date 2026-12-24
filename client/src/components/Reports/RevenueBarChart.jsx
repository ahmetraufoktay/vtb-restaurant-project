const PERIODS = [
  { key: "daily", label: "Günlük" },
  { key: "weekly", label: "Haftalık" },
  { key: "monthly", label: "Aylık" },
  { key: "yearly", label: "Yıllık" },
];

export default function RevenueBarChart({ period, onPeriodChange, data }) {
  const totalRevenue = data.reduce((s, d) => s + d.toplam_gelir, 0);
  const totalOrders = data.reduce((s, d) => s + d.siparis_sayisi, 0);
  const maxRevenue = Math.max(...data.map((d) => d.toplam_gelir), 0);

  return (
    <section className="adminCard">
      <div className="cardHeader">
        <div>
          <h2>Gelir Raporu</h2>
          <p className="cardSub">
            Toplam: <strong>{totalRevenue.toLocaleString("tr-TR")} ₺</strong> ({totalOrders} sipariş)
          </p>
        </div>
        <div className="pillGroup">
          {PERIODS.map((p) => (
            <button
              key={p.key}
              type="button"
              className={`pillBtn ${period === p.key ? "active" : ""}`}
              onClick={() => onPeriodChange(p.key)}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="barChart">
        {data.map((row, idx) => {
          const pct = maxRevenue > 0 ? Math.round((row.toplam_gelir / maxRevenue) * 100) : 0;
          return (
            <div key={row.etiket + idx} className="barCol" title={`${row.etiket}: ${row.toplam_gelir} ₺ (${row.siparis_sayisi} sipariş)`}>
              <span className="barValue">{row.toplam_gelir.toLocaleString("tr-TR")}</span>
              <div className="barTrack">
                <div
                  className={`barFill ${row.toplam_gelir === 0 ? "zero" : ""}`}
                  style={{ height: row.toplam_gelir === 0 ? "3px" : `${Math.max(pct, 5)}%` }}
                />
              </div>
              <span className="barLabel">{row.etiket}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
