import { Router } from "express";
import { query, withTransaction } from "../db.js";
import { HttpError } from "../errors.js";

const router = Router();

router.get("/", async (_req, res) => {
  const { rows } = await query(
    `SELECT rtrim(t.table_no) AS table_no, t.capacity, t.table_status, CASE WHEN (COUNT(r.customer_name) > 0) THEN 'Incoming' ELSE 'Available' END AS incoming_reserv
    FROM dining_table t LEFT OUTER JOIN reservations r ON (
      t.table_no = r.table_no AND r.reserv_date = CURRENT_DATE AND r.reserv_status = 'Waiting' AND r.start_time < (localtime + interval '2 hours'))
    GROUP BY t.table_no
    ORDER BY t.table_no::int`
  );
  res.json(rows);
});

router.get("/:tableNo/orders", async (req, res) => {
  const { rows } = await query(
    `
    SELECT *
    FROM v_order_list
    WHERE table_no = $1
      AND order_status <> 'Paid'
    ORDER BY order_id;
  `,
    [req.params.tableNo]
  );
  res.json(rows);
});

router.post("/:tableNo/clear", async (req, res) => {
  const { tableNo } = req.params;

  await withTransaction(async (client) => {
    const table = await client.query(
      "SELECT 1 FROM dining_table WHERE table_no = $1 FOR UPDATE",
      [tableNo]
    );
    if (table.rows.length === 0) {
      throw new HttpError(404, `Masa ${tableNo} bulunamadı`);
    }
    await client.query(
      "UPDATE dining_table SET table_status = 'Available' WHERE table_no = $1",
      [tableNo]
    );
  });

  res.json({ ok: true });
});

export default router;
