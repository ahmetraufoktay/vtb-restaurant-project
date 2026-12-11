import pg from "pg";
import "dotenv/config";

export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

export async function queryWithNotices(text, params = []) {
  const client = await pool.connect();
  const notices = [];
  const onNotice = (msg) => notices.push(msg.message);
  client.on("notice", onNotice);
  try {
    const result = await client.query(text, params);
    return { rows: result.rows, notices };
  } finally {
    client.off("notice", onNotice);
    client.release();
  }
}
