import { connect, diagnose, labelsBetween } from "./family";
import { fullName, type Workspace, type RelationType, type DirectRelation } from "./types";
import { validateDates, latinNumber } from "./dates";
import { mutateWorkspace } from "./store";
export const commandExamples = ["خاندان احمدی را بساز", "علی رضایی، مرد، متولد ۱۳۷۰/۰۱/۰۱ را اضافه کن", "علی رضایی را به عنوان پدر سارا رضایی ثبت کن", "روابط خاندان را بررسی و رفع اشکال کن"];
function findPerson(workspace: Workspace, name: string) {
  const clean = name.trim().replace(/^«|»$/g, "");
  const exact = workspace.people.filter((p) => fullName(p) === clean);
  if (exact.length === 1) return exact[0];
  const first = workspace.people.filter((p) => p.firstName === clean);
  return first.length === 1 ? first[0] : undefined;
}
export async function executeCommand(command: string, workspace: Workspace, clanId?: string) {
  const input = command.trim(); if (!input) throw new Error("دستور خود را بنویسید.");
  if (/بررسی|رفع.?اشکال|تناقض|سازگار/.test(input)) {
    const clan = workspace.clans.find((c) => c.id === clanId) ?? workspace.clans.find((c) => c.id === workspace.activeClanId);
    const issues = diagnose(workspace, clan?.id);
    const result = await mutateWorkspace({ operation: "repair-clan", id: clan?.id ?? "" });
    return { ...result, message: `${result.message} ${issues.filter((i) => i.severity === "warning").length} مورد نیازمند تکمیل اطلاعات است.` };
  }
  if (/خاندان.*(?:بساز|ایجاد|اضافه)/.test(input)) {
    const match = /(?:خاندان|به نام)\s*[:：]?\s*[«"']?(.+?)(?:[»"']|\s+را\s+(?:بساز|ایجاد|اضافه)|$)/.exec(input);
    if (!match) throw new Error("نام خاندان را این‌طور بنویسید: «خاندان احمدی را بساز».");
    return mutateWorkspace({ operation: "create-clan", name: match[1].trim(), color: "sage" });
  }
  const targetMatch = /(?:به\s*عنوان|نسبت\s+با)\s+(پدر|مادر|همسر|خواهر|برادر|فرزند|پسر|دختر)\s+(.+?)(?:\s+(?:ثبت\s+کن|اضافه\s+کن|قرار\s+بده)|[.!؟]|$)/.exec(input);
  if (targetMatch && /ثبت|اضافه|قرار|تعیین/.test(input)) {
    const types: Record<string, RelationType> = { پدر: "father", مادر: "mother", همسر: "spouse", خواهر: "sibling", برادر: "sibling", فرزند: "child", پسر: "child", دختر: "child" };
    const sourceName = input.slice(0, targetMatch.index).replace(/\s+را\s*$/, "").trim();
    const targetName = targetMatch[2].replace(/\s+را$/, "").trim();
    const source = findPerson(workspace, sourceName), target = findPerson(workspace, targetName);
    if (!source || !target) throw new Error("هر دو فرد باید با نام کامل در فهرست اعضا موجود باشند. اگر عضوی تعریف نشده، ابتدا او را اضافه کنید.");
    const result = connect(workspace, source.id, target.id, types[targetMatch[1]]);
    if (result.error) throw new Error(result.error);
    const saved = await mutateWorkspace({ operation: "add-relation", sourceId: source.id, targetId: target.id, type: types[targetMatch[1]] });
    return { ...saved, message: `پیوند ثبت شد: ${fullName(source)} ← ${labelsBetween(source, target, saved.workspace)[0]} ← ${fullName(target)}` };
  }
  if (/فرد\s+محوری|محور\s+درخت/.test(input)) {
    const match = /^(.+?)\s+را\s+فرد\s+محوری/.exec(input) ?? /^فرد\s+محوری\s+(.+?)(?:\s+(?:را\s+)?(?:انتخاب|قرار|کن|بده)|$)/.exec(input);
    const name = match?.[1].trim(); const person = name ? findPerson(workspace, name) : undefined;
    if (!person) throw new Error("نام فرد محوری را بنویسید؛ مثلاً «علی رضایی را فرد محوری کن».");
    return mutateWorkspace({ operation: "set-center", id: person.id });
  }
  if (/عضو|فرد|شخص/.test(input) && /اضافه|ساختن|ساخت|تعریف/.test(input)) {
    const match = /(?:عضو\s+جدید|فرد|شخص)\s*[:：]?\s*(.+)/.exec(input);
    const name = (match?.[1] ?? "").split(/[،,]/)[0].replace(/\s+(?:مرد|زن|متولد|با|از|علاقه|تاریخ).*$/, "").replace(/\s+را\s+(?:اضافه|تعریف|ثبت|بساز|ساختن).*$/, "").trim();
    const parts = name.split(/\s+/); if (parts.length < 2) throw new Error("نام و نام خانوادگی را با یک فاصله وارد کنید؛ برای تاریخ از فرم افزودن عضو استفاده کنید.");
    const gender = /زن|مادر|دختر|خواهر/.test(input) ? "female" : "male";
    const birthMatch = /متولد\s+([۰-۹\d]{1,4}\/[۰-۹\d]{1,2}\/[۰-۹\d]{1,2})/.exec(input);
    const birthDate = birthMatch ? latinNumber(birthMatch[1].replace(/\//g, "-")) : null;
    const dateError = validateDates({ birthDate, isAlive: true, historical: /تاریخی/.test(input) }); if (dateError) throw new Error(dateError);
    const result = await mutateWorkspace({ operation: "create-person", clanId: clanId ?? workspace.activeClanId, firstName: parts[0], lastName: parts.slice(1).join(" "), gender, birthDate, historical: /تاریخی/.test(input), bio: /علایق\s*[:：]\s*(.+)/.exec(input)?.[1] ?? "" });
    return { ...result, message: `${result.message} برای تکمیل تاریخ، فوت، عکس و پیوندها از فرم اطلاعات عضو استفاده کنید.` };
  }
  throw new Error("این دستور هنوز پشتیبانی نمی‌شود. از دستورهای نمونه استفاده کنید یا اطلاعات و پیوندها را از فرم‌های برنامه تکمیل کنید.");
}
