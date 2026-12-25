import pg from "pg";
import "dotenv/config";
import { AsyncLocalStorage } from "node:async_hooks";

export const dbContext = new AsyncLocalStorage();
export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

const DB_ROLE_MAP = {
    Manager: "manager_role",
    Waiter: "waiter_role",
    Cook: "cook_role"
};

export async function queryWithNotices(text, params = []) {
    const notices = [];
    const result = await withDbClient(async (client) => {
        const noticeHandler = (notice) => {
            notices.push(notice);
        };
        client.on("notice", noticeHandler);
        try {
            return await client.query(text, params);
        }
		finally {
            client.removeListener("notice", noticeHandler);
        }
    });

    return { rows: result.rows, notices };
}

export async function withTransaction(fn) {
    const context = dbContext.getStore();

    if (context?.client) {
        return fn(context.client);
    }

    return withDbClient(async (client) => {
        return dbContext.run({
                ...context,
                client
            },
            () => fn(client)
        );
    });
}

export function runWithDbRole(duty, callback) {
    const dbRole = DB_ROLE_MAP[duty];

    if (!dbRole) {
        throw new Error("Invalid database role");
    }

    return dbContext.run( { dbRole, client: null }, callback);
}

export async function withDbClient(callback) {
    const context = dbContext.getStore();

    if (context?.client) {
        return callback(context.client);
    }

    const client = await pool.connect();
    let transactionStarted = false;

    try {
        await client.query("BEGIN");
        transactionStarted = true;

        if (context?.dbRole) {
            await client.query(`SET LOCAL ROLE ${context.dbRole}`);
        }

        const result = await callback(client);
        await client.query("COMMIT");
        transactionStarted = false;

        return result;
    }
    catch (err) {
        if (transactionStarted) {
            await client.query("ROLLBACK").catch(() => {});
        }

        throw err;
    }
    finally {
        client.release();
    }
}

export async function query(text, params = []) {
    return withDbClient(
        client => client.query(text, params)
    );
}
