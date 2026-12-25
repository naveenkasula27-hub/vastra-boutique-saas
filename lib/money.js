export const inr = (n) =>
  "₹" + Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const inrShort = (n) => {
  const v = Number(n || 0);
  if (v >= 1e7) return "₹" + (v / 1e7).toFixed(2) + " Cr";
  if (v >= 1e5) return "₹" + (v / 1e5).toFixed(2) + " L";
  if (v >= 1000) return "₹" + (v / 1000).toFixed(1) + "k";
  return "₹" + v.toFixed(0);
};

export const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;

/**
 * Indian apparel retail prices are GST-inclusive (MRP style).
 * Given an inclusive line amount and the GST rate, split out the taxable value and tax.
 */
export function splitInclusive(amountInclusive, gstRate) {
  const taxable = round2(amountInclusive / (1 + gstRate / 100));
  const tax = round2(amountInclusive - taxable);
  return { taxable, tax };
}

/** GST slab for apparel: 5% up to ₹1000 per piece, 12% above. */
export function apparelGstRate(pricePerPiece) {
  return Number(pricePerPiece) > 1000 ? 12 : 5;
}

/** Postgres hands back Date objects; older rows and query params may be strings. */
function toDate(v) {
  if (v instanceof Date) return v;
  if (typeof v === "number") return new Date(v);
  if (typeof v === "string") {
    // 'YYYY-MM-DD HH:MM:SS' with no zone came from the old SQLite store (UTC).
    const iso = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(v) ? v.replace(" ", "T") + "Z" : v;
    const d = new Date(iso);
    return isNaN(d) ? null : d;
  }
  return null;
}

const IN = { timeZone: "Asia/Kolkata" };

export const dateIN = (v) => {
  const d = toDate(v);
  return d ? d.toLocaleDateString("en-IN", { ...IN, day: "2-digit", month: "short", year: "numeric" }) : "—";
};

export const dateTimeIN = (v) => {
  const d = toDate(v);
  return d
    ? d.toLocaleString("en-IN", {
        ...IN, day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
      })
    : "—";
};

const ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
  "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function twoDigit(n) {
  if (n < 20) return ONES[n];
  return (TENS[Math.floor(n / 10)] + (n % 10 ? " " + ONES[n % 10] : "")).trim();
}

/** Indian numbering: crore, lakh, thousand, hundred. */
export function rupeesInWords(amount) {
  const rupees = Math.floor(Math.abs(Number(amount) || 0));
  const paise = Math.round((Math.abs(Number(amount) || 0) - rupees) * 100);
  if (rupees === 0 && paise === 0) return "Zero Rupees Only";

  const parts = [];
  const push = (n, label) => { if (n) parts.push(`${twoDigit(n)} ${label}`.trim()); };

  push(Math.floor(rupees / 1e7), "Crore");
  push(Math.floor((rupees % 1e7) / 1e5), "Lakh");
  push(Math.floor((rupees % 1e5) / 1000), "Thousand");
  push(Math.floor((rupees % 1000) / 100), "Hundred");
  const last = rupees % 100;
  if (last) parts.push((parts.length ? "and " : "") + twoDigit(last));

  let out = parts.join(" ") + " Rupees";
  if (paise) out += ` and ${twoDigit(paise)} Paise`;
  return out + " Only";
}
