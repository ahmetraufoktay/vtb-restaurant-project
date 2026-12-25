import { Router } from "express";
import { query, withTransaction } from "../db.js";
import { HttpError } from "../errors.js";

const router = Router();

async function lockTakenOrder(client, orderId, lockedMessage) {
  const order = await client.query(
    "SELECT order_status FROM orders WHERE order_id = $1 FOR UPDATE",
    [orderId]
  );
  if (order.rows.length === 0) {
    throw new HttpError(404, "Sipariş bulunamadı.");
  }
  if (order.rows[0].order_status !== "Taken" && order.rows[0].order_status !== "Ready") {
    throw new HttpError(409, lockedMessage);
  }
}

router.post("/", async (req, res) => {
  const { tableNo, waiterId, lines } = req.body;

  if (!tableNo || !waiterId || !Array.isArray(lines) || lines.length === 0) {
    throw new HttpError(400, "Eksik sipariş bilgisi");
  }

  const wanted = new Map();
  for (const line of lines) {
    if (
      typeof line?.item_id !== "string" ||
      !Number.isInteger(line.amount) ||
      line.amount < 1
    ) {
      throw new HttpError(400, "Hatalı ürün satırı");
    }
    wanted.set(line.item_id, (wanted.get(line.item_id) ?? 0) + line.amount);
  }

  const orderId = await withTransaction(async (client) => {
    const table = await client.query(
      "SELECT table_status FROM dining_table WHERE table_no = $1 FOR UPDATE",
      [tableNo]
    );
    if (table.rows.length === 0) {
      throw new HttpError(404, `Masa ${tableNo} bulunamadı`);
    }

    const ids = [...wanted.keys()];
    const items = await client.query(
      "SELECT item_id, item_name, unit_price, stock FROM item WHERE item_id = ANY($1::text[]) FOR UPDATE",
      [ids]
    );
    if (items.rows.length !== ids.length) {
      throw new HttpError(404, "En az bir ürün yok");
    }

    for (const item of items.rows) {
      if (item.stock < wanted.get(item.item_id)) {
        throw new HttpError(
          409,
          `Yetersiz stok: ${item.item_name} (kalan ${item.stock})`
        );
      }
    }

    const order = await client.query(
      "INSERT INTO orders (ordered_date, order_status, table_no, waiter_id) VALUES (CURRENT_DATE, 'Taken', $1, $2) RETURNING order_id",
      [tableNo, waiterId]
    );
    const newOrderId = order.rows[0].order_id;

    for (const item of items.rows) {
      const amount = wanted.get(item.item_id);

      await client.query(
        `INSERT INTO order_item (order_id, item_id, amount, unit_price)
         VALUES($1, $2, $3, $4)`,
        [newOrderId, item.item_id, amount, item.unit_price]
      );
      await client.query(
        "UPDATE item SET stock = stock - $2 WHERE item_id = $1",
        [item.item_id, amount]
      );
    }

    return newOrderId;
  });

  res.status(201).json({ order_id: orderId });
});

router.patch("/:orderId/items/:itemId", async (req, res) => {
  const { orderId, itemId } = req.params;
  const { amount } = req.body;

  if (!parseInt(orderId) || !itemId) {
    throw new HttpError(400, "Eksik sipariş bilgisi");
  }

  if (!Number.isInteger(amount) || amount < 1) {
    throw new HttpError(400, "Adet en az 1 olmalı");
  }

  await withTransaction(async (client) => {
    await lockTakenOrder(
      client,
      orderId,
      "Hazırlanmaya başlanmış sipariş değiştirilemez."
    );

    const line = await client.query(
      "SELECT amount FROM order_item WHERE order_id = $1 AND item_id = $2 FOR UPDATE",
      [orderId, itemId]
    );
    if (line.rows.length === 0) {
      throw new HttpError(404, "Kalem bulunamadı.");
    }
    const oldAmount = line.rows[0].amount;

    const item = await client.query(
      "SELECT item_name, stock FROM item WHERE item_id = $1 FOR UPDATE",
      [itemId]
    );
    const { item_name, stock } = item.rows[0];

    const diff = amount - oldAmount;
    if (diff > stock) {
      throw new HttpError(409, `Yetersiz stok: ${item_name} (kalan ${stock})`);
    }

    await client.query(
      "UPDATE item SET stock = stock - $2 WHERE item_id = $1",
      [itemId, diff]
    );
    await client.query(
      "UPDATE order_item SET amount = $3 WHERE order_id = $1 AND item_id = $2",
      [orderId, itemId, amount]
    );
  });

  res.status(201).json({ ok: true });
});

router.delete("/:orderId/items/:itemId", async (req, res) => {
  const { orderId, itemId } = req.params;

  if (!parseInt(orderId) || !itemId) {
    throw new HttpError(400, "Eksik sipariş bilgisi");
  }

  const amount = await withTransaction(async (client) => {
    await lockTakenOrder(
      client,
      orderId,
      "Hazırlanmaya başlanan sipariş değiştirilemez"
    );

    const line = await client.query(
      "DELETE FROM order_item WHERE order_id = $1 AND item_id = $2 RETURNING amount",
      [orderId, itemId]
    );
    if (line.rows.length === 0) {
      throw new HttpError(404, "Kalem bulunamadı.");
    }
    const returned = line.rows[0].amount;

    await client.query(
      "UPDATE item SET stock = stock + $2 WHERE item_id = $1",
      [itemId, returned]
    );

    const left = await client.query(
      "SELECT 1 FROM order_item WHERE order_id = $1 LIMIT 1",
      [orderId]
    );
    if (left.rows.length === 0) {
      await client.query("DELETE FROM orders WHERE order_id = $1", [orderId]);
    }
    return returned;
  });

  res.status(200).json({ deleted: true, orderId, itemId, returnedStock: amount });
});

router.delete("/:orderId", async (req, res) => {
  const { orderId } = req.params;

  if (!parseInt(orderId)) {
    throw new HttpError(400, "Eksik sipariş bilgisi");
  }

  await withTransaction(async (client) => {
    await lockTakenOrder(
      client,
      orderId,
      "Hazırlanmaya başlanan sipariş iptal edilemez"
    );

    await client.query(
      `UPDATE item SET stock = item.stock + oi.amount
       FROM order_item oi
       WHERE oi.order_id = $1 AND oi.item_id = item.item_id`,
      [orderId]
    );
    await client.query("DELETE FROM orders WHERE order_id = $1", [orderId]);
  });

  res.json({ ok: true });
});

router.patch("/:orderId", async (req, res) => {
  const { orderId } = req.params;

  if (!parseInt(orderId)) {
    throw new HttpError(400, "Eksik sipariş bilgisi");
  }

  await withTransaction(async (client) => {
    await lockTakenOrder(
      client,
      orderId,
      "Hazırlanmaya başlanan sipariş iptal edilemez"
    );

    await client.query(
      `UPDATE orders SET order_status = 'Served'
       WHERE order_id = $1 AND order_status = 'Ready'`,
      [orderId]
    );
  });

  res.json({ ok: true });
});

// ŞEF İÇİN
router.get("/queue", async (req, res) => {
    const { rows } = await query(`
        SELECT *
        FROM v_order_list
        WHERE order_status = 'Taken'
        UNION
        SELECT *
        FROM v_order_list
        WHERE order_status = 'Ready'
        ORDER BY order_id
    `);

    res.json(rows);
});

export default router;
