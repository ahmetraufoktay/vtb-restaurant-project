import { Router } from "express";
import { query } from "../db.js";
import { HttpError } from "../errors.js";

const router = Router();

async function q(text, params = []) {
    try {
        return (await query(text, params)).rows;
    } catch (err) {
        if (err.code === "23505") throw new HttpError(409, "Bu ID veya kullanıcı adı zaten kayıtlı.");
        if (err.code === "23503") throw new HttpError(409, "Sipariş geçmişi olduğu için silinemez.");
        if (err.code === "23514") throw new HttpError(400, "Geçersiz değer (negatif sayı veya hatalı rol).");
        if (err.code === "P0001") throw new HttpError(400, err.message);
        throw err;
    }
}

// Raporlar
router.get("/reports/revenue", async (req, res) => {
  const period = req.query.period || "daily";
  const rows = await q("SELECT * FROM fn_rapor_gelir($1)", [period]);
  res.json(rows.map((r) => ({
    ...r,
    siparis_sayisi: Number(r.siparis_sayisi),
    toplam_gelir: Number(r.toplam_gelir),
  })));
});

router.get("/reports/staff-of-month", async (req, res) => {
  const now = new Date();
  const year = Number(req.query.year) || now.getFullYear();
  const month = Number(req.query.month) || now.getMonth() + 1;
  const rows = await q("SELECT * FROM fn_ayin_garsonu_ve_sefi($1, $2)", [year, month]);
  res.json(rows.map((r) => ({
    ...r,
    siparis_sayisi: Number(r.siparis_sayisi),
    toplam_ciro: Number(r.toplam_ciro),
  })));
});

router.get("/reports/top-items", async (req, res) => {
    const limit = Number(req.query.limit) || 10;
    const rows = await q(
        "SELECT * FROM fn_urun_satis_raporu($1)",
        [limit]
    );
    res.json(rows.map((r) => ({
        ...r,
        toplam_adet: Number(r.toplam_adet),
        toplam_gelir: Number(r.toplam_gelir)
    })));
});

// Personel & Maaş
router.get("/staff", async (req, res) => {
  res.json(await q("SELECT * FROM fn_staff_listele($1)", [req.query.duty || null]));
});

router.post("/staff", async (req, res) => {
  const { staff_id = null, fname, lname = null, username, password, phone = null, duty, salary = 0 } = req.body;
  if (!fname || !username || !password || !duty) {
    throw new HttpError(400, "Ad, kullanıcı adı, şifre ve görev zorunlu.");
  }
  const [row] = await q(
    "SELECT * FROM fn_staff_ekle($1, $2, $3, $4, $5, $6, $7, $8)",
    [fname, lname, username, password, phone, duty, Number(salary), staff_id]
  );
  res.status(201).json(row);
});

router.patch("/staff/role-salary", async (req, res) => {
  const { duty, salary } = req.body;
  const [row] = await q("SELECT fn_rol_maas_guncelle($1, $2) AS updated", [duty, Number(salary)]);
  res.json(row);
});

router.patch("/staff/:id", async (req, res) => {
  const { fname = null, lname = null, username = null, password = null, phone = null, duty = null, salary = null } = req.body;
  const [row] = await q(
    "SELECT * FROM fn_staff_guncelle($1, $2, $3, $4, $5, $6, $7, $8)",
    [req.params.id, fname, lname, username, password, phone, duty, salary === null ? null : Number(salary)]
  );
  if (!row) throw new HttpError(404, "Personel bulunamadı.");
  res.json(row);
});

router.patch("/staff/:id/salary", async (req, res) => {
  const [row] = await q("SELECT * FROM fn_staff_maas_guncelle($1, $2)", [req.params.id, Number(req.body.salary)]);
  if (!row) throw new HttpError(404, "Personel bulunamadı.");
  res.json(row);
});

router.delete("/staff/:id", async (req, res) => {
  const [row] = await q("SELECT fn_staff_sil($1) AS ok", [req.params.id]);
  if (!row?.ok) throw new HttpError(404, "Personel bulunamadı.");
  res.json({ ok: true });
});

// Ürün & Stok
router.get("/items", async (_req, res) => {
  res.json(await q("SELECT rtrim(item_id) AS item_id, item_name, category, unit_price, stock FROM item ORDER BY category, item_name"));
});

router.post("/items", async (req, res) => {
  const { item_id = null, item_name, category = null, unit_price, stock = 0 } = req.body;
  if (!item_name) throw new HttpError(400, "Ürün adı zorunlu.");
  const [row] = await q(
    "SELECT * FROM fn_urun_ekle($1, $2, $3, $4, $5)",
    [item_name, category, Number(unit_price), Number(stock), item_id]
  );
  res.status(201).json(row);
});

router.patch("/items/:id", async (req, res) => {
  const { item_name = null, category = null, unit_price = null, stock = null } = req.body;
  const [row] = await q(
    "SELECT * FROM fn_urun_guncelle($1, $2, $3, $4, $5)",
    [req.params.id, item_name, category, unit_price === null ? null : Number(unit_price), stock === null ? null : Number(stock)]
  );
  if (!row) throw new HttpError(404, "Ürün bulunamadı.");
  res.json(row);
});

router.patch("/items/:id/stock", async (req, res) => {
  const [row] = await q(
    "SELECT * FROM fn_urun_stok_guncelle($1, $2, $3)",
    [req.params.id, Number(req.body.amount), req.body.mode === "delta"]
  );
  if (!row) throw new HttpError(404, "Ürün bulunamadı.");
  res.json(row);
});

router.delete("/items/:id", async (req, res) => {
  const [row] = await q("SELECT fn_urun_sil($1) AS ok", [req.params.id]);
  if (!row?.ok) throw new HttpError(404, "Ürün bulunamadı.");
  res.json({ ok: true });
});

export default router;
