import { toGregorian, toJalaali, isValidJalaaliDate } from "jalaali-js";
import type { Calendar, Era, Person } from "./types";

export const calendarNames: Record<Calendar, string> = { gregorian: "میلادی", jalali: "شمسی", hijri: "قمری" };
export const persianMonths = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];
export const islamicMonths = ["محرم", "صفر", "ربیع‌الاول", "ربیع‌الثانی", "جمادی‌الاول", "جمادی‌الثانیه", "رجب", "شعبان", "رمضان", "شوال", "ذوالقعده", "ذوالحجه"];
export function persianNumber(value: string | number): string { return String(value).replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)]); }
export function latinNumber(value: string): string { return value.replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit))).replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit))); }
export function dateToISO(date: Date): string {
  const year = date.getFullYear();
  return `${year < 0 ? "-" : ""}${String(Math.abs(year)).padStart(4, "0")}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
export function gregorianToISO(year: number, month: number, day: number): string {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(12, 0, 0, 0);
  return dateToISO(date);
}
export function dateParts(value: string, calendar: Calendar): { year: number; month: number; day: number } {
  const [year, month, day] = value.split("-").map(Number);
  if (calendar === "gregorian") return { year, month, day };
  const date = new Date(`${value}T12:00:00Z`);
  if (calendar === "jalali") { const p = toJalaali(date); return { year: p.jy, month: p.jm, day: p.jd }; }
  return new Intl.DateTimeFormat("en-US-u-ca-islamic-umalqura", { year: "numeric", month: "numeric", day: "numeric", timeZone: "UTC" }).formatToParts(date).reduce((acc, part) => { if (part.type === "year") acc.year = Number(part.value); if (part.type === "month") acc.month = Number(part.value); if (part.type === "day") acc.day = Number(part.value); return acc; }, { year: 0, month: 0, day: 0 });
}
export function partsToISO(parts: { year: number; month: number; day: number }, calendar: Calendar): string {
  if (calendar === "gregorian") return gregorianToISO(parts.year, parts.month, parts.day);
  if (calendar === "jalali") { const date = toGregorian(parts.year, parts.month, parts.day); return gregorianToISO(date.gy, date.gm, date.gd); }
  let low = 0, high = 4500;
  const probe = new Date("2000-01-01T12:00:00Z");
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    probe.setUTCDate(1); probe.setUTCFullYear(mid, parts.month - 1, 1); probe.setUTCHours(12, 0, 0, 0);
    const p = dateParts(dateToISO(probe), "hijri");
    const order = p.year * 10000 + p.month * 100 + p.day;
    const wanted = parts.year * 10000 + parts.month * 100 + parts.day;
    if (order < wanted) low = mid + 1; else high = mid;
  }
  const result = dateToISO(new Date(low * 86400000));
  const actual = dateParts(result, "hijri");
  if (actual.year !== parts.year || actual.month !== parts.month || actual.day !== parts.day) throw new Error("تاریخ قمری معتبر نیست؛ روز و ماه را بررسی کنید.");
  return result;
}
export function calendarISO(value: string, calendar: Calendar): string {
  const p = dateParts(value, calendar);
  return `${p.year}/${String(p.month).padStart(2, "0")}/${String(p.day).padStart(2, "0")}`;
}
export function displayDate(value: string | null, calendar: Calendar, era: Era = "AD", approximate = false): string {
  if (!value) return "ثبت نشده";
  return `${approximate ? "حدوداً " : ""}${persianNumber(calendarISO(value, calendar))}${era === "BCE" ? " پیش از میلاد" : calendar === "gregorian" && calendarISO(value, calendar).slice(0, 1) !== "۰" ? " میلادی" : ""}`;
}
export function personDate(person: Person, field: "birth" | "death"): string {
  return field === "birth" ? displayDate(person.birthDate, person.birthCalendar, person.birthEra, person.birthApproximate) : displayDate(person.deathDate, person.deathCalendar, person.deathEra, person.deathApproximate);
}
export function getAge(person: Person): number | null {
  if (!person.birthDate) return null;
  const startYear = Number(person.birthDate.slice(0, 4)) * (person.birthEra === "BCE" ? -1 : 1);
  const endYear = person.isAlive ? new Date().getFullYear() : person.deathDate ? Number(person.deathDate.slice(0, 4)) * (person.deathEra === "BCE" ? -1 : 1) : null;
  if (endYear === null || person.birthApproximate || (!person.isAlive && person.deathApproximate)) return null;
  return Math.max(0, endYear - startYear);
}
export function validateDates(input: { birthDate?: string | null; deathDate?: string | null; birthCalendar?: Calendar; deathCalendar?: Calendar; birthEra?: Era; deathEra?: Era; isAlive?: boolean; historical?: boolean }): string | null {
  if (!input.historical && (input.birthEra === "BCE" || input.deathEra === "BCE")) return "امکان پیش از میلاد فقط برای افراد تاریخی فعال است.";
  for (const field of ["birth", "death"] as const) {
    const value = input[`${field}Date`];
    if (!value) continue;
    if (!/^-?\d{4,6}-\d{2}-\d{2}$/.test(value)) return "تاریخ را به‌صورت سال/ماه/روز وارد کنید.";
    try {
      const calendar = input[`${field}Calendar`] ?? "jalali";
      const era = input[`${field}Era`] ?? "AD";
      const iso = partsToISO(dateParts(value, calendar), calendar);
      const year = Number(iso.slice(0, 6).replace(/^-/, ""));
      if ((year === 0 && era === "AD") || (year === 1 && era === "BCE") || (year === 0 && era === "BCE")) return "سال صفر میلادی وجود ندارد؛ یک سال قبل از میلاد، ۱ پیش از میلاد است.";
      input[`${field}Date`] = iso;
    } catch { return `تاریخ ${field === "birth" ? "تولد" : "فوت"} معتبر نیست. روز و ماه تقویم را بررسی کنید.`; }
  }
  if (input.birthDate && input.deathDate) {
    const b = Number(input.birthDate.slice(0, 6).replace(/^-/, "")) * (input.birthEra === "BCE" ? -1 : 1);
    const d = Number(input.deathDate.slice(0, 6).replace(/^-/, "")) * (input.deathEra === "BCE" ? -1 : 1);
    if (d < b) return "تاریخ فوت نمی‌تواند قبل از تاریخ تولد باشد.";
  }
  if (!input.isAlive && !input.deathDate) return "برای فرد درگذشته، تاریخ فوت را وارد کنید یا تاریخ تقریبی را ثبت کنید.";
  return null;
}
export { isValidJalaaliDate };
