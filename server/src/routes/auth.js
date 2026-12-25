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
        return res.status(401).json({
            error: "Kullanıcı adı veya şifre hatalı"
        });
    }
    await new Promise((resolve, reject) => {
        req.session.regenerate(err => {
            if (err) reject(err);
            else resolve();
        });
    });
    req.session.user = {
        id: u.staff_id,
        duty: u.duty
    };
    await new Promise((resolve, reject) => {
        req.session.save(err => {
            if (err) reject(err);
            else resolve();
        });
    });
    res.json({
        user: {
            id: u.staff_id,
            fname: u.fname,
            lname: u.lname,
            duty: u.duty
        }
    });
});

router.post("/logout", (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            return res.status(500).json({
                error: "Logout failed"
            });
        }

        res.clearCookie("vtb.sid");
        res.json({ message: "Logout successful" });
    });
});

export default router;
