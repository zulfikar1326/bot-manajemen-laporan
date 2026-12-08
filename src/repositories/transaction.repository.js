import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL CHECK (type IN ('masuk', 'keluar')),
    date TEXT NOT NULL,
    description TEXT NOT NULL,
    unit TEXT NOT NULL DEFAULT '-',
    quantity REAL NOT NULL DEFAULT 1,
    unit_price REAL NOT NULL DEFAULT 0,
    total REAL NOT NULL,
    note TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_transactions_date
    ON transactions (date, id);
`;

const UPDATE_COLUMNS = new Set([
  "type",
  "date",
  "description",
  "unit",
  "quantity",
  "unit_price",
  "total",
  "note",
]);

function buildPeriodFilter(period) {
  const conditions = [];
  const params = [];

  if (period?.year) {
    conditions.push("substr(date, 1, 4) = ?");
    params.push(String(period.year));
  }

  if (period?.month) {
    conditions.push("substr(date, 6, 2) = ?");
    params.push(String(period.month).padStart(2, "0"));
  }

  return {
    sql: conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "",
    params,
  };
}

function toNumber(value) {
  return Number(value) || 0;
}

export function createTransactionRepository(dbPath) {
  if (dbPath !== ":memory:") {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA busy_timeout = 5000;");
  db.exec(SCHEMA);

  const statements = {
    insert: db.prepare(`
      INSERT INTO transactions
        (type, date, description, unit, quantity, unit_price, total, note)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `),
    byId: db.prepare("SELECT * FROM transactions WHERE id = ?"),
    remove: db.prepare("DELETE FROM transactions WHERE id = ?"),
  };

  function findById(id) {
    return statements.byId.get(id) ?? null;
  }

  function insert(transaction) {
    const result = statements.insert.run(
      transaction.type,
      transaction.date,
      transaction.description,
      transaction.unit,
      transaction.quantity,
      transaction.unit_price,
      transaction.total,
      transaction.note,
    );

    return findById(Number(result.lastInsertRowid));
  }

  function update(id, patch) {
    const columns = Object.keys(patch).filter((column) =>
      UPDATE_COLUMNS.has(column),
    );

    if (columns.length === 0) return findById(id);

    const assignments = columns.map((column) => `${column} = ?`);
    const values = columns.map((column) => patch[column]);

    db.prepare(
      `UPDATE transactions
       SET ${assignments.join(", ")}, updated_at = datetime('now')
       WHERE id = ?`,
    ).run(...values, id);

    return findById(id);
  }

  function remove(id) {
    return statements.remove.run(id).changes > 0;
  }

  function list(period, limit = 12) {
    const filter = buildPeriodFilter(period);
    const safeLimit = Math.max(1, Number(limit) || 12);

    return db
      .prepare(
        `SELECT * FROM transactions
         ${filter.sql}
         ORDER BY date DESC, id DESC
         LIMIT ${safeLimit}`,
      )
      .all(...filter.params);
  }

  function listAll(period) {
    const filter = buildPeriodFilter(period);

    return db
      .prepare(
        `SELECT * FROM transactions
         ${filter.sql}
         ORDER BY date ASC, id ASC`,
      )
      .all(...filter.params);
  }

  function summary(period) {
    const filter = buildPeriodFilter(period);

    const row = db
      .prepare(
        `SELECT
           COALESCE(SUM(CASE WHEN type = 'masuk' THEN total END), 0) AS total_budget,
           COALESCE(SUM(CASE WHEN type = 'keluar' THEN total END), 0) AS total_expense,
           COALESCE(SUM(CASE WHEN type = 'masuk' THEN 1 ELSE 0 END), 0) AS count_masuk,
           COALESCE(SUM(CASE WHEN type = 'keluar' THEN 1 ELSE 0 END), 0) AS count_keluar
         FROM transactions
         ${filter.sql}`,
      )
      .get(...filter.params);

    const totalBudget = toNumber(row.total_budget);
    const totalExpense = toNumber(row.total_expense);

    return {
      totalBudget,
      totalExpense,
      balance: totalBudget - totalExpense,
      countMasuk: toNumber(row.count_masuk),
      countKeluar: toNumber(row.count_keluar),
    };
  }

  function topExpenses(period, limit = 3) {
    const filter = buildPeriodFilter(period);
    const conditions = [filter.sql ? filter.sql.replace(/^WHERE /, "") : null, "type = 'keluar'"]
      .filter(Boolean)
      .join(" AND ");

    return db
      .prepare(
        `SELECT description, SUM(total) AS total
         FROM transactions
         WHERE ${conditions}
         GROUP BY description
         ORDER BY total DESC
         LIMIT ${Math.max(1, Number(limit) || 3)}`,
      )
      .all(...filter.params);
  }

  return {
    findById,
    insert,
    update,
    remove,
    list,
    listAll,
    summary,
    topExpenses,
    close() {
      try {
        db.exec("PRAGMA wal_checkpoint(TRUNCATE);");
      } catch {
        // Kalau checkpoint gagal, tetap tutup database.
      }
      db.close();
    },
  };
}
