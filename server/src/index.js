import express from "express";
import { query } from "./db.js";
import authRouter from "./routes/auth.js";
import tablesRouter from "./routes/tables.js";
import itemsRouter from "./routes/items.js";
import ordersRouter from "./routes/orders.js";
import reservationsRouter from "./routes/reservations.js";
import adminRouter from "./routes/admin.js";
import session from "express-session";
import { authenticate } from "./middleware/auth.js";

const app = express();
app.use(express.json());
app.use(session({
    name: "vtb.sid",
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: false,
        sameSite: "lax",
        maxAge: 8 * 60 * 60 * 1000
    }
}));

app.use("/api/auth", authRouter);
app.use("/api", authenticate);
app.use("/api/tables", tablesRouter);
app.use("/api/items", itemsRouter);
app.use("/api/orders", ordersRouter);
app.use("/api/reservations", reservationsRouter);
app.use("/api/admin", adminRouter);

app.get("/api/health", async (_req, res) => {
    const { rows } = await query("SELECT now() AS zaman");
    res.json({ ok: true, db: rows[0].zaman });
});

app.use((err, _req, res, _next) => {
  const status = err.status ?? 500;
  if (status === 500) console.error(err);
  res.status(status).json({
    ok: false,
    error: status === 500 ? "Sunucu hatası" : err.message,
  });
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`API: http://localhost:${port}`));
