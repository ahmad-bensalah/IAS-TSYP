// Formats from MASTER.md: "Tue 2 Dec", 24-hour time, space as thousands separator, units always.
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const toDate = (v: string | Date) => (typeof v === "string" ? new Date(v.length === 10 ? v + "T00:00:00" : v) : v);

export function day(v?: string | Date | null) {
  if (!v) return "—";
  const d = toDate(v);
  return `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}
export function dayYear(v?: string | Date | null) {
  if (!v) return "—";
  const d = toDate(v);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}
export function time(v?: string | Date | null) {
  if (!v) return "—";
  const d = toDate(v);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}
export function dayTime(v?: string | Date | null) {
  return v ? `${day(v)}, ${time(v)}` : "—";
}
export function num(n?: number | null, digits = 0) {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  const [i, f] = Math.abs(n).toFixed(digits).split(".");
  const s = i.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return (n < 0 ? "−" : "") + s + (f ? "." + f : "");
}
export const tnd = (n?: number | null) => `${num(n)} TND`;
export function ago(v?: string | Date | null) {
  if (!v) return "—";
  const s = (Date.now() - toDate(v).getTime()) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86400)} d ago`;
}
export const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
