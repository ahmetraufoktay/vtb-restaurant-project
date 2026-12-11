import express from "express";
import bcrypt from "bcrypt";
import { pool } from "./db.js";

const app = express();
app.use(express.json());

app.get("/api/health", async (_req, res) => {
  const { rows } = await pool.query("SELECT now() AS zaman");
  res.json({ ok: true, db: rows[0].zaman });
});

app.post("/api/login", async (req, res) => {
  const { username, pass } = req.body;
  const { rows } = await pool.query(
    "SELECT user_id, fname, lname, role, pass_hash FROM users WHERE username = $1 AND active",
    [username]
  );
  const u = rows[0];
  if (!u || !(await bcrypt.compare(pass, u.pass_hash))) {
    return res.status(401).json({ error: "Kullanıcı adı veya şifre hatalı" });
  }
  res.json({ user: { id: u.user_id, fname: u.fname, lname: u.lname, role: u.role } });
});

app.use((err, _req, res, _next) => {
  res.status(400).json({ ok: false, error: err.message });
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`API: http://localhost:${port}`));
