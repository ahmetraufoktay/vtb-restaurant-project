import { Router } from "express";
import { pool, queryWithNotices } from "../db.js";

const router = Router();

async function query (q, p) {
    const client = await pool.connect();
    let res
    try {
        await client.query('BEGIN');
        try {
            res = await client.query(q, p)
            await client.query('COMMIT')
        } catch (err) {
            await client.query('ROLLBACK')
            throw err
        }
    } finally {
        client.release();
    }
    return res
};

router.get("/", async (req, res) => {
	const { search, date, status } = req.query;
    const conditions = [];
	const values = [];

	if (search) {
		values.push(`%${search}%`);
		const n = values.length;

		conditions.push(`
			(customer_name ILIKE $${n}
			OR customer_phone::text ILIKE $${n}
			OR table_no::text ILIKE $${n})
		`);
	}

	if (date) {
		values.push(date);
		conditions.push(`reserv_date = $${values.length}::date`);
	}

	if (status && status !== "all") {
		values.push(status);
		conditions.push(`reserv_status = $${values.length}`);
	}

	const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

	const { rows, notices } = await queryWithNotices(`SELECT *, TO_CHAR(reserv_date, 'YYYY-MM-DD') AS reserv_date_display FROM reservations `
		 + whereClause + ` ORDER BY reserv_date, CASE WHEN reserv_status = 'Waiting' THEN 0 ELSE 1 END, start_time`, values);
         
	res.json(rows);
});

router.post("/form", async (req, res) => {
    const { customer_name, customer_phone, end_time, people, reserv_date, start_time } = req.body;

	const today = new Intl.DateTimeFormat("en-CA", {
		timeZone: "Europe/Istanbul",
		year: "numeric",
		month: "2-digit",
		day: "2-digit"
	}).format(new Date());

	if (reserv_date < today || end_time <= start_time) {
		return res.status(400).json({ error: "Hatalı giriş" });
	}
	else if (end_time > "22:30" || start_time < "09:00") {
		return res.status(401).json({ error: "Mesai saatleri dışı"});
	}

    const client = await pool.connect();
	try {
		await client.query("BEGIN");

		const tables = await client.query(
            "SELECT table_no \
            FROM dining_table \
            ORDER BY table_no \
            FOR UPDATE"
		);

		const { rows } = await client.query(
			"SELECT table_no \
			FROM dining_table t \
			WHERE capacity >= $1 AND NOT EXISTS ( \
				SELECT * \
				FROM reservations r \
				WHERE t.table_no = r.table_no AND r.reserv_date = $2 AND $3 < r.end_time AND $4 > r.start_time) \
			ORDER BY capacity, table_no",
			[people, reserv_date, start_time, end_time]
		);

		const u = rows[0];
		if (!u) {
			return res.status(401).json({ error: "Uygun masa bulunamadı" });
		}

		await client.query(`
            INSERT INTO reservations (
                table_no, reserv_date, start_time,
                end_time, people, customer_name,
                customer_phone, reserv_status
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, 'Waiting')
        `, [
            u["table_no"],
            reserv_date,
            start_time,
            end_time,
            people,
            customer_name,
            customer_phone
        ]);

		await client.query("COMMIT");

        res.status(201).json({ message: "Rezervasyon oluşturuldu" });
	}
	catch (err) {
        await client.query("ROLLBACK");
        console.error(err);
        res.status(500).json({ error: "Rezervasyon oluşturulamadı" });
	}
	finally {
        client.release();
    }
});

router.post("/update", async (req, res) => {
	const { table_no, reserv_date, start_time } = req.body;
	const { rows } = await query(
		"SELECT table_status FROM dining_table WHERE table_no = $1",
		[table_no]
	);
	if (rows[0]["table_status"] !== "Available") {
		return res.status(500).json({ error: "Masa boş değil." });
	}
	await query(
		"UPDATE reservations SET reserv_status = 'Dining' WHERE reserv_status = 'Waiting' AND table_no = $1 AND reserv_date = $2 AND start_time = $3",
		[table_no, reserv_date, start_time]
	);
	await query(
		"UPDATE dining_table SET table_status = 'Occupied' WHERE table_status = 'Available' AND table_no = $1",
		[table_no]
	);
	res.json(rows);
});

router.post("/delete", async (req, res) => {
	const { table_no, reserv_date, start_time } = req.body;
	const { rows } = await query(
		"DELETE FROM reservations WHERE reserv_status = 'Waiting' AND table_no = $1 AND reserv_date = $2 AND start_time = $3",
		[table_no, reserv_date, start_time]
	);
	res.json(rows);
});

export default router;
