import { Router } from "express";
import { pool, withTransaction } from "../db.js";
import { HttpError } from "../errors.js";

const router = Router();

router.get("/", async (_req, res) => {
  const { rows } = await pool.query(
    `SELECT rtrim(t.table_no) AS table_no, t.capacity, t.table_status, CASE WHEN (COUNT(r.customer_name) > 0) THEN 'Incoming' ELSE 'Available' END AS incoming_reserv
    FROM dining_table t LEFT OUTER JOIN reservations r ON (
      t.table_no = r.table_no AND r.reserv_date = CURRENT_DATE AND r.reserv_status = 'Waiting' AND r.start_time < (localtime + interval '2 hours'))
    GROUP BY t.table_no
    ORDER BY t.table_no::int`
  );
  res.json(rows);
});

router.get("/:tableNo/orders", async (req, res) => {
  const { rows } = await pool.query(
    `
    SELECT o.order_id, o.ordered_date::text AS ordered_date, o.order_status,
           rtrim(o.table_no) AS table_no, o.waiter_id, o.cook_id,
           json_agg(json_build_object(
             'item_id', oi.item_id, 'item_name', i.item_name,
             'amount', oi.amount, 'unit_price', oi.unit_price
           ) ORDER BY i.item_name) AS items
    FROM orders o
    JOIN order_item oi USING (order_id)
    JOIN item i USING (item_id)
    WHERE o.table_no = $1 AND o.order_status <> 'Paid'
    GROUP BY o.order_id
    ORDER BY o.order_id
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
      "UPDATE orders SET order_status = 'Paid' WHERE table_no = $1 AND order_status <> 'Paid'",
      [tableNo]
    );
    await client.query(
      `UPDATE reservations SET reserv_status = 'Over'
       WHERE table_no = $1 AND reserv_date = CURRENT_DATE
         AND reserv_status = 'Dining'`,
      [tableNo]
    );
    await client.query(
      "UPDATE dining_table SET table_status = 'Available' WHERE table_no = $1",
      [tableNo]
    );
  });

  res.json({ ok: true });
});

export default router;
