const rupiahFormatter = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 0,
});

const quantityFormatter = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 2,
});

export function formatRupiah(value) {
  const amount = Math.round(Number(value) || 0);
  const sign = amount < 0 ? "-" : "";

  return `${sign}Rp ${rupiahFormatter.format(Math.abs(amount))}`;
}

export function formatQuantity(value) {
  return quantityFormatter.format(Number(value) || 0);
}

export function formatPlainNumber(value) {
  return rupiahFormatter.format(Math.round(Number(value) || 0));
}

export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => {
    const map = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return map[char];
  });
}
