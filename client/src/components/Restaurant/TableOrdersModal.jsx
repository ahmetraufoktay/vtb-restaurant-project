// TableOrdersModal.jsx
// Dolu bir masanın açık siparişleri: listeleme, adet güncelleme, kalem silme,
// sipariş iptali, yeni sipariş ve masa temizleme.
// Veriyi tutmaz: her işlem üst bileşenden gelen callback ile yapılır.
// Callback'ler async: başarıda true, hatada false döner.

/* eslint-disable react/prop-types */
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import "./TableOrdersModal.css";

const STATUS_LABEL = {
  Taken: "Alındı",
  Ready: "Hazır",
  Served: "Servis edildi",
  Paid: "Ödendi",
};

const tl = (n) => `${n.toLocaleString("tr-TR")} ₺`;
const orderTotal = (order) =>
  order.items.reduce((sum, l) => sum + l.amount * l.unit_price, 0);

export default function TableOrdersModal({
  table,
  orders,
  items,
  error,
  onClose,
  onCreateOrder,
  onUpdateItem,
  onRemoveItem,
  onCancelOrder,
  onClearTable,
  onDeliverOrder,
}) {
  // "orders": sipariş listesi, "new": yeni sipariş formu, "clear": temizleme onayı
  const [view, setView] = useState("orders");

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const stockOf = useMemo(
    () => Object.fromEntries(items.map((i) => [i.item_id, i.stock])),
    [items]
  );

  const occupied = table.table_status === "Occupied";
  const tableTotal = orders.reduce((sum, o) => sum + orderTotal(o), 0);
  const unservedCount = orders.filter((o) => o.order_status !== "Served").length;

  return (
    <div className="ordersOverlay" onClick={onClose}>
      <section
        className="ordersModal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ordersModalTitle"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="ordersHeader">
          <div>
            <h2 id="ordersModalTitle">Masa {table.table_no}</h2>
            <span className="ordersSub">
              {table.capacity} kişilik · {occupied ? "Dolu" : "Boş"}
            </span>
          </div>
          <button className="ordersClose" onClick={onClose} aria-label="Kapat">
            ×
          </button>
        </header>

        {error && (
          <p className="ordersError" role="alert">
            {error}
          </p>
        )}

        <div className="ordersBody">
          {view === "new" ? (
            <NewOrderForm
              items={items}
              onCancel={() => setView("orders")}
              onSubmit={async (lines) =>
                (await onCreateOrder(lines)) && setView("orders")
              }
            />
          ) : table.incoming_reserv === 'Incoming' && table.table_status !== "Occupied" ? (
              <div className="incomingReservationNotice">
                <span className="noticeIcon">ⓘ</span>
                <span>Bu masanın yaklaşan bir rezervasyonu var.</span>
              </div>
          ) : orders.length === 0 ? (
            <p className="ordersEmpty">
              {occupied
                ? "Bu masada açık sipariş yok."
                : "Masa boş. Sipariş verilince dolu olarak işaretlenecek."}
            </p>
          ) : (
            <ul className="orderList">
              {orders.map((order) => (
                <OrderCard
                  key={order.order_id}
                  order={order}
                  stockOf={stockOf}
                  onUpdateItem={onUpdateItem}
                  onRemoveItem={onRemoveItem}
                  onCancelOrder={onCancelOrder}
                  onDeliverOrder={onDeliverOrder}
                />
              ))}
            </ul>
          )}
        </div>
        
        {view !== "new" && table.incoming_reserv === "Incoming" && table.table_status !== "Occupied" && (
          <footer className="ordersFooter">
            <Link className="panelLink" to="/waiter/reservation">
              <span>Rezervasyonlara git</span>
            </Link>
          </footer>
        )}

        {view !== "new" && (table.incoming_reserv !== "Incoming" || table.table_status === "Occupied") && (
          <footer className="ordersFooter">
            <div className="ordersTotal">
              <span>Masa toplamı</span>
              <strong>{tl(tableTotal)}</strong>
            </div>

            {view === "clear" ? (
              <div className="clearConfirm">
                <p>
                  Masa {table.table_no} temizlensin mi? Açık siparişler{" "}
                  <b>Ödendi</b> olarak kapanacak.
                  {unservedCount > 0 && (
                    <span className="clearWarn">
                      {" "}
                      Dikkat: {unservedCount} sipariş henüz servis edilmedi.
                    </span>
                  )}
                </p>
                <div className="ordersActions">
                  <button className="btn ghost" onClick={() => setView("orders")}>
                    Vazgeç
                  </button>
                  <button className="btn danger" onClick={onClearTable}>
                    Evet, temizle
                  </button>
                </div>
              </div>
            ) : (
              <div className="ordersActions">
                {occupied && (
                  <button className="btn ghost" onClick={() => setView("clear")}>
                    Masayı temizle
                  </button>
                )}
                <button className="btn primary" onClick={() => setView("new")}>
                  + Yeni sipariş
                </button>
              </div>
            )}
          </footer>
        )}
      </section>
    </div>
  );
}

function OrderCard({ order, stockOf, onUpdateItem, onRemoveItem, onCancelOrder, onDeliverOrder }) {
  const [confirmCancel, setConfirmCancel] = useState(false);
  const editable = order.order_status === "Taken";

  return (
    <li className="orderCard">
      <header className="orderCardHeader">
      <span className="orderNo">Sipariş #{order.order_id}</span>

      <div className="orderHeaderActions">
        {order.order_status === "Ready" && (
          <button type="button" className="deliverOrderButton" onClick={() => {onDeliverOrder(order.order_id)}}>
            Teslim et
          </button>
        )}

        <span className={`statusBadge status-${order.order_status}`}>
          {STATUS_LABEL[order.order_status]}
        </span>
      </div>
    </header>

      <ul className="orderLines">
        {order.items.map((line) => (
          <li key={line.item_id} className="orderLine">
            <span className="lineName">{line.item_name}</span>

            {editable ? (
              <div className="stepper">
                <button
                  aria-label={`${line.item_name} adedini azalt`}
                  disabled={line.amount <= 1}
                  onClick={() =>
                    onUpdateItem(order.order_id, line.item_id, line.amount - 1)
                  }
                >
                  −
                </button>
                <span>{line.amount}</span>
                <button
                  aria-label={`${line.item_name} adedini artır`}
                  disabled={!stockOf[line.item_id]}
                  onClick={() =>
                    onUpdateItem(order.order_id, line.item_id, line.amount + 1)
                  }
                >
                  +
                </button>
              </div>
            ) : (
              <span className="lineAmount">× {line.amount}</span>
            )}

            <span className="lineTotal">
              {tl(line.amount * line.unit_price)}
              <small>{tl(line.unit_price)} / adet</small>
            </span>

            {editable && (
              <button
                className="lineRemove"
                aria-label={`${line.item_name} kalemini sil`}
                onClick={() => onRemoveItem(order.order_id, line.item_id)}
              >
                ×
              </button>
            )}
          </li>
        ))}
      </ul>

      <footer className="orderCardFooter">
        {editable ? (
          confirmCancel ? (
            <span className="cancelConfirm">
              İptal edilsin mi?
              <button className="link" onClick={() => setConfirmCancel(false)}>
                Hayır
              </button>
              <button
                className="link danger"
                onClick={() => onCancelOrder(order.order_id)}
              >
                Evet, iptal et
              </button>
            </span>
          ) : (
            <button className="link danger" onClick={() => setConfirmCancel(true)}>
              Siparişi iptal et
            </button>
          )
        ) : (
          <span className="lockedNote">Hazırlanan sipariş değiştirilemez</span>
        )}
        <strong>{tl(orderTotal(order))}</strong>
      </footer>
    </li>
  );
}

function NewOrderForm({ items, onSubmit, onCancel }) {
  const [qty, setQty] = useState({}); // { item_id: adet }

  const byCategory = useMemo(() => {
    const groups = {};
    for (const item of items) {
      (groups[item.category] ??= []).push(item);
    }
    return Object.entries(groups);
  }, [items]);

  const change = (item, diff) =>
    setQty((q) => {
      const n = Math.min(item.stock, Math.max(0, (q[item.item_id] ?? 0) + diff));
      return { ...q, [item.item_id]: n };
    });

  const lines = Object.entries(qty)
    .filter(([, amount]) => amount > 0)
    .map(([item_id, amount]) => ({ item_id, amount }));
  const total = lines.reduce(
    (sum, l) => sum + l.amount * items.find((i) => i.item_id === l.item_id).unit_price,
    0
  );

  return (
    <div className="newOrder">
      {byCategory.map(([category, list]) => (
        <section key={category} className="menuGroup">
          <h3>{category}</h3>
          <ul>
            {list.map((item) => {
              const n = qty[item.item_id] ?? 0;
              const out = item.stock === 0;
              return (
                <li key={item.item_id} className={`menuItem${out ? " out" : ""}`}>
                  <div className="menuInfo">
                    <span className="lineName">{item.item_name}</span>
                    <small>
                      {tl(item.unit_price)} ·{" "}
                      {out ? "Stokta yok" : `Stok: ${item.stock}`}
                    </small>
                  </div>
                  <div className="stepper">
                    <button
                      aria-label={`${item.item_name} azalt`}
                      disabled={n === 0}
                      onClick={() => change(item, -1)}
                    >
                      −
                    </button>
                    <span>{n}</span>
                    <button
                      aria-label={`${item.item_name} ekle`}
                      disabled={n >= item.stock}
                      onClick={() => change(item, 1)}
                    >
                      +
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      <div className="newOrderBar">
        <div className="ordersTotal">
          <span>{lines.length} ürün</span>
          <strong>{tl(total)}</strong>
        </div>
        <div className="ordersActions">
          <button className="btn ghost" onClick={onCancel}>
            Vazgeç
          </button>
          <button
            className="btn primary"
            disabled={lines.length === 0}
            onClick={() => onSubmit(lines)}
          >
            Siparişi ver
          </button>
        </div>
      </div>
    </div>
  );
}
