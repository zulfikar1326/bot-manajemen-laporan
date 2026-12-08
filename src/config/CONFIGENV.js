import "dotenv/config";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PROJECT_ROOT = path.resolve(
  fileURLToPath(new URL("../..", import.meta.url)),
);

/**
 * Membaca dan memvalidasi environment variable.
 * Jangan pernah mengembalikan objek error diam-diam: gagalkan startup.
 */
export function configENV() {
  const token = process.env.TOKEN;
  const dbPath = process.env.DB_PATH?.trim()
    ? path.resolve(PROJECT_ROOT, process.env.DB_PATH.trim())
    : path.join(PROJECT_ROOT, "data", "kas-gudang.db");

  if (!token || token.trim() === "") {
    throw new Error(
      "TOKEN belum diisi. Salin .env_example menjadi .env lalu isi TOKEN.",
    );
  }

  return { token, dbPath };
}
