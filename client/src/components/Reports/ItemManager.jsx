import { useState } from "react";

const EMPTY = { item_id: "", item_name: "", category: "Ana Yemek", unit_price: "", stock: "0" };

export default function ItemManager({ items, onSave, onStock, onDelete }) {
  const [editingId, setEditingId] = useState(null); // null | "new" | item_id
  const [form, setForm] = useState(EMPTY);
  const [stocks, setStocks] = useState({});

  function startEdit(item) {
    setForm(item ? { ...item, unit_price: String(item.unit_price), stock: String(item.stock) } : EMPTY);
    setEditingId(item ? item.item_id : "new");
  }

  async function submitForm(e) {
    e.preventDefault();
    const body = { ...form, unit_price: Number(form.unit_price), stock: Number(form.stock || 0) };
    if (await onSave(editingId === "new" ? null : editingId, body)) setEditingId(null);
  }

  return (
    <section className="adminCard">
      <div className="cardHeader">
        <h2>Ürün & Stok Yönetimi</h2>
        <button type="button" className="btn primary" onClick={() => startEdit(null)}>
          + Yeni Ürün
        </button>
      </div>

      {editingId && (
        <form className="inlineCardForm" onSubmit={submitForm}>
          <h3>{editingId === "new" ? "Yeni Ürün Ekle" : `Düzenle (${editingId})`}</h3>
          <div className="formGrid">
            {editingId === "new" && <input maxLength={5} placeholder="ID (boşsa otomatik)" value={form.item_id} onChange={(e) => setForm({ ...form, item_id: e.target.value })} />}
            <input maxLength={30} placeholder="Ürün Adı *" required value={form.item_name} onChange={(e) => setForm({ ...form, item_name: e.target.value })} />
            <input maxLength={20} placeholder="Kategori" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
            <input type="number" min="0" placeholder="Fiyat (₺) *" required value={form.unit_price} onChange={(e) => setForm({ ...form, unit_price: e.target.value })} />
            <input type="number" min="0" placeholder="Stok *" required value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} />
          </div>
          <div className="rowActions">
            <button type="submit" className="btn primary">Kaydet</button>
            <button type="button" className="btn ghost" onClick={() => setEditingId(null)}>İptal</button>
          </div>
        </form>
      )}

      <div className="tableWrap">
        <table className="adminTable">
          <thead>
            <tr>
              <th>ID</th><th>Ürün</th><th>Kategori</th><th>Fiyat</th><th>Stok</th><th>Stok Güncelle</th><th>İşlem</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.item_id}>
                <td>{item.item_id}</td>
                <td><strong>{item.item_name}</strong></td>
                <td>{item.category || "—"}</td>
                <td>{item.unit_price} ₺</td>
                <td><span className={`badge ${item.stock === 0 ? "out" : "ok"}`}>{item.stock}</span></td>
                <td>
                  <div className="inlineCell">
                    <button type="button" className="btn small ghost" onClick={() => onStock(item.item_id, 10, "delta")}>+10</button>
                    <input type="number" min="0" value={stocks[item.item_id] ?? item.stock} onChange={(e) => setStocks({ ...stocks, [item.item_id]: e.target.value })} />
                    <button type="button" className="btn small gold" onClick={() => onStock(item.item_id, Number(stocks[item.item_id] ?? item.stock), "set")}>Kaydet</button>
                  </div>
                </td>
                <td className="rowActions">
                  <button type="button" className="btn small ghost" onClick={() => startEdit(item)}>Düzenle</button>
                  <button type="button" className="btn small danger" onClick={() => window.confirm(`${item.item_name} silinsin mi?`) && onDelete(item.item_id)}>Sil</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
