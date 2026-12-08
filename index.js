import "dotenv/config";
import { configENV } from "./src/config/CONFIGENV.js";
import { createBot } from "./src/bot/create-bot.js";
import { createTransactionRepository } from "./src/repositories/transaction.repository.js";
import { createTransactionService } from "./src/services/transaction.service.js";
import { createExportService } from "./src/services/export.service.js";

const { token, dbPath } = configENV();

const repository = createTransactionRepository(dbPath);
const transactionService = createTransactionService({ repository });
const exportService = createExportService();
const bot = createBot({ token, transactionService, exportService });

bot.start({
  onStart: (info) => {
    console.log(`Bot @${info.username} sudah jalan.`);
    console.log(`Database: ${dbPath}`);
  },
});

function shutdown() {
  bot.stop();
  repository.close();
}

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
