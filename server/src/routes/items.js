import { Router } from "express";
import { pool } from "../db.js";

const router = Router();

router.get("/", async (_req, res) => {
  const { rows } = await pool.query(
    "SELECT item_id, item_name, category, unit_price, stock FROM item"
  );
  res.json(rows);
});

export default router;
