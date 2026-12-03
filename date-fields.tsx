"use client";
import { useEffect, useState } from "react";
import { CalendarDays, Cake, Flower2 } from "lucide-react";
import type { Calendar, Era } from "@/lib/types";
import { calendarNames, dateParts, partsToISO, persianMonths, islamicMonths, latinNumber, persianNumber } from "@/lib/dates";
export function DateFields({ label, value, onChange, calendar, onCalendarChange, era, onEraChange, historical, approximate, onApproximateChange }: { label: string; value: string | null; onChange: (value: string | null) => void; calendar: Calendar; onCalendarChange: (calendar: Calendar) => void; era: Era; onEraChange: (era: Era) => void; historical: boolean; approximate: boolean; onApproximateChange: (value: boolean) => void }) {
  const [parts, setParts] = useState({ year: "", month: "1", day: "1" });
  const [error, setError] = useState("");
  useEffect(() => { if (value) { const p = dateParts(value, calendar); setParts({ year: String(p.year), month: String(p.month), day: String(p.day) }); } else setParts({ year: "", month: "1", day: "1" }); setError(""); }, [value, calendar]);
  const update = (next: typeof parts) => {
    setParts(next); setError("");
    if (!next.year) { onChange(null); return; }
    try { const iso = partsToISO({ year: Number(latinNumber(next.year)), month: Number(next.month), day: Number(next.day) }, calendar); const year = Number(iso.slice(0, 6)); if (era === "AD" && year === 0 || era === "BCE" && year === 1) throw new Error(); onChange(iso); }
    catch { setError("روز یا ماه را بررسی کنید."); }
  };
  const months = calendar === "jalali" ? persianMonths : calendar === "hijri" ? islamicMonths : ["ژانویه", "فوریه", "مارس", "آوریل", "مه", "ژوئن", "ژوئیه", "اوت", "سپتامبر", "اکتبر", "نوامبر", "دسامبر"];
  return <div className="date-field"><div className="field-heading"><span>{label === "تاریخ تولد" ? <Cake size={16} /> : <Flower2 size={16} />}{label}</span><div className="calendar-tabs" aria-label={`تقویم ${label}`}>{(Object.keys(calendarNames) as Calendar[]).map((c) => <button key={c} type="button" className={calendar === c ? "active" : ""} onClick={() => onCalendarChange(c)}>{calendarNames[c]}</button>)}</div></div><div className="date-inputs"><div className="year-input"><input aria-label={`سال ${label}`} placeholder="سال" inputMode="numeric" maxLength={6} value={parts.year} onChange={(e) => update({ ...parts, year: e.target.value })} /><span>سال</span></div><select aria-label={`ماه ${label}`} value={parts.month} onChange={(e) => update({ ...parts, month: e.target.value })}>{months.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select><select aria-label={`روز ${label}`} value={parts.day} onChange={(e) => update({ ...parts, day: e.target.value })}>{Array.from({ length: 31 }, (_, i) => <option key={i} value={i + 1}>{persianNumber(i + 1)}</option>)}</select>{historical && <select aria-label={`دورهٔ ${label}`} value={era} onChange={(e) => onEraChange(e.target.value as Era)}><option value="AD">بعد از میلاد</option><option value="BCE">پیش از میلاد</option></select>}</div><div className="date-checks"><label className="checkbox-label"><input type="checkbox" checked={approximate} onChange={(e) => onApproximateChange(e.target.checked)} />تاریخ تقریبی</label>{historical && <span className="field-note"><CalendarDays size={12} />{era === "BCE" ? "سال پیش از میلاد را بدون علامت وارد کنید" : "تاریخ را به‌صورت دستی وارد کنید"}</span>}</div>{error && <p className="field-error">{error}</p>}</div>;
}
