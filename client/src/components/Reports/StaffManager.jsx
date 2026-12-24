import { useState } from "react";

const DUTIES = ["Waiter", "Cook", "Manager"];
const EMPTY = { staff_id: "", fname: "", lname: "", username: "", password: "", phone: "", duty: "Waiter", salary: "25000" };

export default function StaffManager({ staff, dutyFilter, onDutyFilterChange, onSave, onSalary, onRoleSalary, onDelete }) {
  const [editingId, setEditingId] = useState(null); // null | "new" | staff_id
  const [form, setForm] = useState(EMPTY);
  const [roleSalary, setRoleSalary] = useState({ duty: "Waiter", salary: "" });
  const [salaries, setSalaries] = useState({});

  function startEdit(m) {
    setForm(m ? { ...m, password: "", salary: String(m.salary ?? 0) } : EMPTY);
    setEditingId(m ? m.staff_id : "new");
  }

  async function submitForm(e) {
    e.preventDefault();
    const body = { ...form, salary: Number(form.salary || 0) };
    if (editingId !== "new" && !body.password) delete body.password;
    if (await onSave(editingId === "new" ? null : editingId, body)) setEditingId(null);
  }

  return (
    <section className="adminCard">
      <div className="cardHeader">
        <h2>Personel & Maaş Yönetimi</h2>
        <button type="button" className="btn primary" onClick={() => startEdit(null)}>
          + Yeni Personel
        </button>
      </div>

      <div className="toolbarRow">
        <div className="pillGroup">
          <button type="button" className={`pillBtn ${dutyFilter === "" ? "active" : ""}`} onClick={() => onDutyFilterChange("")}>Tümü</button>
          {DUTIES.map((d) => (
            <button key={d} type="button" className={`pillBtn ${dutyFilter === d ? "active" : ""}`} onClick={() => onDutyFilterChange(d)}>{d}</button>
          ))}
        </div>

        <form className="inlineForm" onSubmit={async (e) => {
          e.preventDefault();
          if (await onRoleSalary(roleSalary.duty, Number(roleSalary.salary))) setRoleSalary({ ...roleSalary, salary: "" });
        }}>
          <select value={roleSalary.duty} onChange={(e) => setRoleSalary({ ...roleSalary, duty: e.target.value })}>
            {DUTIES.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
          <input type="number" min="0" placeholder="Rol maaşı (₺)" value={roleSalary.salary} onChange={(e) => setRoleSalary({ ...roleSalary, salary: e.target.value })} required />
          <button type="submit" className="btn gold">Role Uygula</button>
        </form>
      </div>

      {editingId && (
        <form className="inlineCardForm" onSubmit={submitForm}>
          <h3>{editingId === "new" ? "Yeni Personel Ekle" : `Düzenle (${editingId})`}</h3>
          <div className="formGrid">
            {editingId === "new" && <input maxLength={5} placeholder="ID (boşsa otomatik)" value={form.staff_id} onChange={(e) => setForm({ ...form, staff_id: e.target.value })} />}
            <select value={form.duty} onChange={(e) => setForm({ ...form, duty: e.target.value })}>
              {DUTIES.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <input maxLength={20} placeholder="Ad *" required value={form.fname} onChange={(e) => setForm({ ...form, fname: e.target.value })} />
            <input maxLength={20} placeholder="Soyad" value={form.lname} onChange={(e) => setForm({ ...form, lname: e.target.value })} />
            <input maxLength={20} placeholder="Kullanıcı Adı *" required value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
            <input type="password" placeholder={editingId === "new" ? "Şifre *" : "Yeni şifre (opsiyonel)"} required={editingId === "new"} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            <input maxLength={15} placeholder="Telefon" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <input type="number" min="0" placeholder="Maaş (₺) *" required value={form.salary} onChange={(e) => setForm({ ...form, salary: e.target.value })} />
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
              <th>ID</th><th>Ad Soyad</th><th>Kullanıcı</th><th>Telefon</th><th>Görev</th><th>Maaş (₺)</th><th>İşlem</th>
            </tr>
          </thead>
          <tbody>
            {staff.map((m) => (
              <tr key={m.staff_id}>
                <td>{m.staff_id}</td>
                <td><strong>{m.fname} {m.lname}</strong></td>
                <td>@{m.username}</td>
                <td>{m.phone || "—"}</td>
                <td><span className={`badge role-${m.duty}`}>{m.duty}</span></td>
                <td>
                  <div className="inlineCell">
                    <input type="number" min="0" value={salaries[m.staff_id] ?? m.salary} onChange={(e) => setSalaries({ ...salaries, [m.staff_id]: e.target.value })} />
                    <button type="button" className="btn small gold" onClick={() => onSalary(m.staff_id, Number(salaries[m.staff_id] ?? m.salary))}>Güncelle</button>
                  </div>
                </td>
                <td className="rowActions">
                  <button type="button" className="btn small ghost" onClick={() => startEdit(m)}>Düzenle</button>
                  <button type="button" className="btn small danger" onClick={() => window.confirm(`${m.fname} silinsin mi?`) && onDelete(m.staff_id)}>Sil</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
