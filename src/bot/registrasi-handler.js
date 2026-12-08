import { createTransactionPresenter } from "../presenters/transaction.presenter.js";
import { createWizardPresenter } from "../presenters/wizard.presenter.js";

/**
 * Daftar presenter. Tambah fitur baru di sini.
 */
export function registerHandlers(bot, { transactionService, exportService }) {
  bot.use(createTransactionPresenter({ transactionService, exportService }));
  bot.use(createWizardPresenter({ transactionService }));
}
