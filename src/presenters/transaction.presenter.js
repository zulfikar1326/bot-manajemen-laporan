import { Composer, InlineKeyboard, InputFile } from "grammy";
import {
  escapeHtml,
} from "../utils/format.js";
import {
  extractTrailingDate,
  parseExpenseInput,
  parseId,
} from "../utils/parse.js";
import { parsePeriod } from "../utils/period.js";
import {
  addedView,
  deleteConfirmView,
  deletedView,
  editHelpView,
  exportCaption,
  helpView,
  listView,
  startView,
  summaryView,
  updatedView,
} from "../views/transaction.view.js";

function mainMenuKeyboard() {
  return new InlineKeyboard()
    .text("Tambah", "menu:tambah")
    .text("Laporan", "menu:laporan")
    .row()
    .text("Export Excel", "menu:export");
}

export function createTransactionPresenter({
  transactionService,
  exportService,
}) {
  const composer = new Composer();

  async function reply(ctx, view) {
    await ctx.reply(view.text, { parse_mode: "HTML" });
  }

  async function replyError(ctx, error) {
    await ctx.reply(`⚠️ ${escapeHtml(error.message)}`, {
      parse_mode: "HTML",
    });
  }

  async function sendSummary(ctx, periodArgs) {
    const period = parsePeriod(periodArgs);
    const summary = transactionService.summary(period);
    const topExpenses = transactionService.topExpenses(period, 3);

    await reply(
      ctx,
      summaryView({
        summary,
        periodLabel: period.label,
        topExpenses,
      }),
    );
  }

  async function sendExport(ctx, periodArgs) {
    const period = parsePeriod(periodArgs);
    const transactions = transactionService.listAll(period);

    if (transactions.length === 0) {
      throw new Error(`Belum ada transaksi pada ${period.label}.`);
    }

    const summary = transactionService.summary(period);
    const buffer = await exportService.createWorkbookBuffer({
      transactions,
      summary,
      period,
    });
    const fileName = exportService.buildFileName(period);

    await ctx.replyWithDocument(new InputFile(buffer, fileName), {
      caption: exportCaption({ summary, periodLabel: period.label }),
      parse_mode: "HTML",
    });
  }

  composer.command("start", async (ctx) => {
    await ctx.reply(startView().text, {
      parse_mode: "HTML",
      reply_markup: mainMenuKeyboard(),
    });
  });

  composer.command("help", async (ctx) => {
    await reply(ctx, helpView());
  });

  composer.command("masuk", async (ctx) => {
    try {
      const extracted = extractTrailingDate(ctx.match);
      const tokens = extracted.text
        .replace(/^rp\.?\s*/i, "")
        .split(/\s+/)
        .filter(Boolean);

      if (tokens.length === 0) {
        throw new Error(
          "Format: /masuk <nominal> [keterangan], contoh /masuk 500000 Dana awal",
        );
      }

      const [amount, ...descriptionParts] = tokens;
      const transaction = transactionService.add({
        type: "masuk",
        amount,
        description: descriptionParts.join(" "),
        date: extracted.date,
      });

      await reply(ctx, addedView(transaction));
    } catch (error) {
      await replyError(ctx, error);
    }
  });

  composer.command("keluar", async (ctx) => {
    try {
      const input = parseExpenseInput(ctx.match);
      const transaction = transactionService.add({ type: "keluar", ...input });

      await reply(ctx, addedView(transaction));
    } catch (error) {
      await replyError(ctx, error);
    }
  });

  composer.command("daftar", async (ctx) => {
    try {
      const period = parsePeriod(ctx.match);
      const transactions = transactionService.list(period, 12);

      await reply(
        ctx,
        listView(transactions, { periodLabel: period.label, limit: 12 }),
      );
    } catch (error) {
      await replyError(ctx, error);
    }
  });

  composer.command("laporan", async (ctx) => {
    try {
      await sendSummary(ctx, ctx.match);
    } catch (error) {
      await replyError(ctx, error);
    }
  });

  composer.command("export", async (ctx) => {
    try {
      await sendExport(ctx, ctx.match);
    } catch (error) {
      await replyError(ctx, error);
    }
  });

  composer.command("edit", async (ctx) => {
    try {
      const raw = String(ctx.match ?? "").trim();

      if (!raw) {
        throw new Error("Format: /edit <id> <field> <nilai>");
      }

      const [idRaw, field, ...valueParts] = raw.split(/\s+/);
      const id = parseId(idRaw);
      const value = valueParts.join(" ").trim();

      if (!field) {
        const transaction = transactionService.get(id);
        await reply(ctx, editHelpView(transaction));
        return;
      }

      if (!value) {
        throw new Error("Nilai baru belum diisi.");
      }

      const transaction = transactionService.update(id, field, value);
      await reply(ctx, updatedView(transaction));
    } catch (error) {
      await replyError(ctx, error);
    }
  });

  composer.command("hapus", async (ctx) => {
    try {
      const id = parseId(ctx.match);
      const transaction = transactionService.get(id);
      const keyboard = new InlineKeyboard()
        .text("Hapus", `hapus:${id}:ya`)
        .text("Batal", `hapus:${id}:tidak`);

      await ctx.reply(deleteConfirmView(transaction).text, {
        parse_mode: "HTML",
        reply_markup: keyboard,
      });
    } catch (error) {
      await replyError(ctx, error);
    }
  });

  composer.callbackQuery(/^hapus:(\d+):(ya|tidak)$/, async (ctx) => {
    const id = Number(ctx.match[1]);
    const action = ctx.match[2];

    await ctx.answerCallbackQuery();

    if (action === "tidak") {
      await ctx.editMessageText("Penghapusan dibatalkan.");
      return;
    }

    try {
      const transaction = transactionService.remove(id);
      await ctx.editMessageText(deletedView(transaction).text, {
        parse_mode: "HTML",
      });
    } catch (error) {
      await ctx.editMessageText(`⚠️ ${escapeHtml(error.message)}`, {
        parse_mode: "HTML",
      });
    }
  });

  composer.callbackQuery("menu:laporan", async (ctx) => {
    await ctx.answerCallbackQuery();

    try {
      await sendSummary(ctx, "");
    } catch (error) {
      await replyError(ctx, error);
    }
  });

  composer.callbackQuery("menu:export", async (ctx) => {
    await ctx.answerCallbackQuery();

    try {
      await sendExport(ctx, "");
    } catch (error) {
      await replyError(ctx, error);
    }
  });

  return composer;
}
