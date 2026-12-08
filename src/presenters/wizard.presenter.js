import { Composer, InlineKeyboard } from "grammy";
import { parseMoney, parseQuantity } from "../utils/parse.js";
import { parseDateInput } from "../utils/date.js";
import { escapeHtml } from "../utils/format.js";
import { addedView } from "../views/transaction.view.js";
import {
  wizardCancelledView,
  wizardConfirmView,
  wizardPromptView,
  wizardTypeView,
} from "../views/wizard.view.js";

const CONFIRM_KEYBOARD = new InlineKeyboard()
  .text("Simpan", "wiz:simpan")
  .text("Batal", "wiz:batal");

function cleanText(value, label, max) {
  const text = String(value ?? "").trim();

  if (!text) throw new Error(`${label} tidak boleh kosong.`);
  if (text.length > max) throw new Error(`${label} maksimal ${max} karakter.`);

  return text;
}

/**
 * Memajukan satu langkah wizard. Mengembalikan objek baru supaya session
 * grammy pasti menyimpan perubahannya.
 */
function advanceWizard(wizard, rawText) {
  const text = String(rawText ?? "").trim();
  const data = { ...wizard.data };

  if (wizard.type === "masuk") {
    switch (wizard.step) {
      case "amount": {
        const amount = parseMoney(text);

        if (!Number.isFinite(amount) || amount <= 0) {
          throw new Error("Nominal harus angka lebih dari 0.");
        }

        data.amount = amount;
        return { ...wizard, data, step: "description" };
      }
      case "description": {
        data.description =
          text === "-" ? "Dana masuk" : cleanText(text, "Keterangan", 200);
        return { ...wizard, data, step: "date" };
      }
      case "date": {
        data.date = parseDateInput(text);
        return { ...wizard, data, step: "confirm" };
      }
      default:
        throw new Error("Langkah input tidak dikenal.");
    }
  }

  switch (wizard.step) {
    case "description": {
      data.description = cleanText(text, "Nama pengeluaran", 200);
      return { ...wizard, data, step: "quantity" };
    }
    case "quantity": {
      const quantity = parseQuantity(text);

      if (!Number.isFinite(quantity) || quantity <= 0) {
        throw new Error("Quantity harus angka lebih dari 0.");
      }

      data.quantity = quantity;
      return { ...wizard, data, step: "unit" };
    }
    case "unit": {
      data.unit = cleanText(text, "Satuan", 20);
      return { ...wizard, data, step: "price" };
    }
    case "price": {
      const price = parseMoney(text);

      if (!Number.isFinite(price) || price <= 0) {
        throw new Error("Harga satuan harus angka lebih dari 0.");
      }

      data.price = price;
      return { ...wizard, data, step: "date" };
    }
    case "date": {
      data.date = parseDateInput(text);
      return { ...wizard, data, step: "confirm" };
    }
    default:
      throw new Error("Langkah input tidak dikenal.");
  }
}

export function createWizardPresenter({ transactionService }) {
  const composer = new Composer();

  async function startWizard(ctx, { edit = false } = {}) {
    ctx.session.wizard = { type: null, step: "type", data: {} };

    const options = {
      parse_mode: "HTML",
      reply_markup: new InlineKeyboard()
        .text("Dana masuk", "wiz:type:masuk")
        .text("Pengeluaran", "wiz:type:keluar")
        .row()
        .text("Batal", "wiz:batal"),
    };

    if (edit) {
      await ctx.editMessageText(wizardTypeView(), options);
    } else {
      await ctx.reply(wizardTypeView(), options);
    }
  }

  composer.command("tambah", async (ctx) => {
    await startWizard(ctx);
  });

  composer.command("batal", async (ctx) => {
    const wasActive = Boolean(ctx.session.wizard);
    ctx.session.wizard = null;

    await ctx.reply(
      wasActive ? "Input dibatalkan." : "Tidak ada input yang sedang berjalan.",
    );
  });

  composer.callbackQuery("menu:tambah", async (ctx) => {
    await ctx.answerCallbackQuery();
    await startWizard(ctx, { edit: true });
  });

  composer.callbackQuery("wiz:batal", async (ctx) => {
    ctx.session.wizard = null;
    await ctx.answerCallbackQuery();
    await ctx.editMessageText(wizardCancelledView());
  });

  for (const type of ["masuk", "keluar"]) {
    composer.callbackQuery(`wiz:type:${type}`, async (ctx) => {
      const wizard = ctx.session.wizard;

      if (!wizard) {
        await ctx.answerCallbackQuery({
          text: "Sesi sudah berakhir. Jalankan /tambah lagi.",
          show_alert: true,
        });
        return;
      }

      const firstStep = type === "masuk" ? "amount" : "description";
      ctx.session.wizard = {
        ...wizard,
        type,
        step: firstStep,
        data: {},
      };

      await ctx.answerCallbackQuery();
      await ctx.editMessageText(wizardPromptView(type, firstStep), {
        parse_mode: "HTML",
      });
    });
  }

  composer.callbackQuery("wiz:simpan", async (ctx) => {
    const wizard = ctx.session.wizard;

    if (!wizard || wizard.step !== "confirm") {
      await ctx.answerCallbackQuery({
        text: "Input sudah tidak aktif. Jalankan /tambah lagi.",
        show_alert: true,
      });
      return;
    }

    try {
      const transaction =
        wizard.type === "masuk"
          ? transactionService.add({
              type: "masuk",
              amount: wizard.data.amount,
              description: wizard.data.description,
              date: wizard.data.date,
            })
          : transactionService.add({
              type: "keluar",
              description: wizard.data.description,
              quantity: wizard.data.quantity,
              unit: wizard.data.unit,
              unit_price: wizard.data.price,
              date: wizard.data.date,
            });

      ctx.session.wizard = null;

      await ctx.answerCallbackQuery({ text: "Tersimpan" });
      await ctx.editMessageText(addedView(transaction).text, {
        parse_mode: "HTML",
      });
    } catch (error) {
      await ctx.answerCallbackQuery({ text: "Gagal menyimpan" });
      await ctx.reply(`⚠️ ${escapeHtml(error.message)}`, {
        parse_mode: "HTML",
      });
    }
  });

  composer.on("message:text", async (ctx) => {
    const text = ctx.message.text.trim();

    if (text.startsWith("/")) return;

    let wizard = ctx.session.wizard;

    if (!wizard) return;

    if (wizard.step === "type") {
      const answer = text.toLowerCase();

      if (!["masuk", "keluar"].includes(answer)) {
        await ctx.reply(
          "Pilih lewat tombol di atas, atau ketik <code>masuk</code> / <code>keluar</code>.",
          { parse_mode: "HTML" },
        );
        return;
      }

      const firstStep = answer === "masuk" ? "amount" : "description";
      ctx.session.wizard = {
        ...wizard,
        type: answer,
        step: firstStep,
        data: {},
      };

      await ctx.reply(wizardPromptView(answer, firstStep), {
        parse_mode: "HTML",
      });
      return;
    }

    if (wizard.step === "confirm") {
      await ctx.reply("Tekan tombol Simpan atau Batal di atas.");
      return;
    }

    try {
      wizard = advanceWizard(wizard, text);
      ctx.session.wizard = wizard;

      if (wizard.step === "confirm") {
        await ctx.reply(wizardConfirmView(wizard), {
          parse_mode: "HTML",
          reply_markup: CONFIRM_KEYBOARD,
        });
      } else {
        await ctx.reply(wizardPromptView(wizard.type, wizard.step), {
          parse_mode: "HTML",
        });
      }
    } catch (error) {
      await ctx.reply(`⚠️ ${escapeHtml(error.message)}`, {
        parse_mode: "HTML",
      });
    }
  });

  return composer;
}
