import { Router } from "express";
import bcrypt from "bcrypt";
import { pool } from "../db.js";

const router = Router();

router.post("/login", async (req, res) => {
  const { username, pass } = req.body;
  const { rows } = await pool.query(
    "SELECT staff_id, fname, lname, duty, password_hash FROM staff WHERE username = $1",
    [username]
  );
  const u = rows[0];
  if (!u || !(await bcrypt.compare(pass, u.password_hash))) {
    return res.status(401).json({ error: "Kullanıcı adı veya şifre hatalı" });
  }
  res.json({
    user: { id: u.staff_id, fname: u.fname, lname: u.lname, duty: u.duty },
  });
});

export default router;
