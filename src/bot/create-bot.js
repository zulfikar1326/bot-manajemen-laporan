import "dotenv/config";
import { Bot, session } from "grammy";
import { registerHandlers } from "./registrasi-handler.js";

/**
 * Composition root bot: merakit dependency dan memasang presenter.
 */
export function createBot({ token, transactionService, exportService }) {
  const bot = new Bot(token);

  bot.use(session({ initial: () => ({}) }));

  // Kalau user menjalankan command lain di tengah wizard, input lama dibuang
  // supaya pesan berikutnya tidak dianggap jawaban wizard.
  bot.use(async (ctx, next) => {
    const text = ctx.message?.text;

    if (text?.startsWith("/") && ctx.session?.wizard) {
      const command = text.split(/\s+/)[0].toLowerCase();

      if (!["/tambah", "/batal"].includes(command)) {
        ctx.session.wizard = null;
      }
    }

    await next();
  });

  registerHandlers(bot, { transactionService, exportService });

  bot.catch(async (err) => {
    console.error("Bot error:", err.error);

    try {
      await err.ctx.reply("Terjadi kesalahan. Silakan coba lagi.");
    } catch {
      // Abaikan kegagalan saat mengirim pesan error.
    }
  });

  return bot;
}
