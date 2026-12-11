import express from "express";
import { pool } from "./db.js";

const app = express();
app.use(express.json());

app.get("/api/health", async (_req, res) => {
  const { rows } = await pool.query("SELECT now() AS zaman");
  res.json({ ok: true, db: rows[0].zaman });
});

app.use((err, _req, res, _next) => {
  res.status(400).json({ ok: false, error: err.message });
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`API: http://localhost:${port}`));
