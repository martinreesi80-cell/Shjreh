import { db } from "@/db";
import { clans, people, relations, media, preferences } from "@/db/schema";
import { eq } from "drizzle-orm";
import type { Workspace, Person, Relation, DirectRelation, Calendar, Era } from "./types";
import { connect, diagnose, validateNewRelation } from "./family";
import { validateDates } from "./dates";

type Executor = Pick<typeof db, "select" | "insert" | "update" | "delete">;
export const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export async function loadWorkspace(client: Executor = db): Promise<Workspace> {
  const [clanRows, personRows, relationRows, mediaRows, prefRows] = await Promise.all([
    client.select().from(clans).orderBy(clans.createdAt), client.select().from(people).orderBy(people.createdAt),
    client.select().from(relations), client.select({ id: media.id, clanId: media.clanId, personId: media.personId, kind: media.kind, filename: media.filename, mimeType: media.mimeType, createdAt: media.createdAt }).from(media).orderBy(media.createdAt),
    client.select().from(preferences).where(eq(preferences.id, "personal")),
  ]);
  return JSON.parse(JSON.stringify({ clans: clanRows, people: personRows, relations: relationRows, media: mediaRows, centerPersonId: prefRows[0]?.centerPersonId ?? null, activeClanId: prefRows[0]?.activeClanId ?? null })) as Workspace;
}
const text = (value: unknown, max = 200) => typeof value === "string" ? value.trim().slice(0, max) : "";
async function personInput(input: Record<string, unknown>, client: Executor, previous?: Person): Promise<typeof people.$inferInsert> {
  const p = { ...previous, ...input };
  const error = validateDates({ ...p, isAlive: p.isAlive ?? true });
  if (error) throw new Error(error);
  if (!text(p.firstName, 80) || !text(p.lastName, 80)) throw new Error("نام و نام خانوادگی را وارد کنید.");
  if (p.gender !== "male" && p.gender !== "female") throw new Error("جنسیت را انتخاب کنید.");
  if (p.birthCalendar && !["jalali", "gregorian", "hijri"].includes(p.birthCalendar)) throw new Error("تقویم تولد معتبر نیست.");
  if (p.deathCalendar && !["jalali", "gregorian", "hijri"].includes(p.deathCalendar)) throw new Error("تقویم فوت معتبر نیست.");
  if (p.birthEra && !["AD", "BCE"].includes(p.birthEra) || p.deathEra && !["AD", "BCE"].includes(p.deathEra)) throw new Error("دورهٔ تاریخ معتبر نیست.");
  const clanId = String(p.clanId), photoId = typeof p.photoId === "string" && uuidPattern.test(p.photoId) ? p.photoId : null;
  if (photoId) {
    const [photo] = await client.select({ id: media.id, clanId: media.clanId }).from(media).where(eq(media.id, photoId));
    if (!photo || photo.clanId !== clanId) throw new Error("عکس انتخاب‌شده به این خاندان تعلق ندارد.");
  }
  return { clanId, firstName: text(p.firstName, 80), lastName: text(p.lastName, 80), gender: p.gender,
    birthDate: p.birthDate ? String(p.birthDate) : null, deathDate: p.deathDate ? String(p.deathDate) : null,
    birthCalendar: (p.birthCalendar ?? "jalali") as Calendar, deathCalendar: (p.deathCalendar ?? "jalali") as Calendar,
    birthEra: (p.birthEra ?? "AD") as Era, deathEra: (p.deathEra ?? "AD") as Era,
    birthApproximate: !!p.birthApproximate, deathApproximate: !!p.deathApproximate, isAlive: p.isAlive !== false,
    historical: !!p.historical, birthPlace: text(p.birthPlace), bio: text(p.bio, 10000),
    interests: Array.isArray(p.interests) ? p.interests.filter((x): x is string => typeof x === "string").slice(0, 40).map((x) => x.slice(0, 60)) : [], photoId };
}
export async function mutateWorkspace(input: Record<string, unknown>): Promise<{ workspace: Workspace; message: string }> {
  return db.transaction(async (tx) => {
    let workspace = await loadWorkspace(tx);
    const operation = String(input.operation ?? ""), id = String(input.id ?? "");
    let message = "تغییرات ذخیره شد.";
    if (["delete-clan", "update-clan", "repair-clan", "update-person", "delete-person", "delete-relation", "set-center", "set-active-clan"].includes(operation) && !uuidPattern.test(id)) throw new Error("شناسهٔ درخواست معتبر نیست.");
    const color = ["sage", "blue", "rose", "amber", "violet"].includes(String(input.color)) ? String(input.color) : "sage";
    if (operation === "create-clan") {
      const name = text(input.name, 120); if (!name) throw new Error("نام خاندان را وارد کنید.");
      const [clan] = await tx.insert(clans).values({ name, description: text(input.description, 2000), color }).returning();
      workspace.clans.push(JSON.parse(JSON.stringify(clan))); message = `خاندان «${name}» ساخته شد.`;
    } else if (operation === "update-clan") {
      const name = text(input.name, 120); if (!name) throw new Error("نام خاندان را وارد کنید.");
      const [clan] = await tx.update(clans).set({ name, description: text(input.description, 2000), color }).where(eq(clans.id, id)).returning();
      if (!clan) throw new Error("خاندان پیدا نشد.");
      workspace.clans = workspace.clans.map((c) => c.id === id ? JSON.parse(JSON.stringify(clan)) : c); message = "اطلاعات خاندان به‌روز شد.";
    } else if (operation === "delete-clan") {
      await tx.delete(clans).where(eq(clans.id, id));
      workspace.clans = workspace.clans.filter((c) => c.id !== id); workspace.people = workspace.people.filter((p) => p.clanId !== id); workspace.relations = workspace.relations.filter((r) => r.clanId !== id); workspace.media = workspace.media.filter((m) => m.clanId !== id);
      if (workspace.centerPersonId && !workspace.people.some((p) => p.id === workspace.centerPersonId)) workspace.centerPersonId = null;
      if (workspace.activeClanId === id) workspace.activeClanId = null;
      message = "خاندان و تمام اطلاعات وابسته حذف شد.";
    } else if (operation === "create-person" || operation === "update-person") {
      const clanId = operation === "create-person" ? String(input.clanId ?? "") : workspace.people.find((p) => p.id === id)?.clanId;
      if (!clanId || !workspace.clans.some((c) => c.id === clanId)) throw new Error("ابتدا یک خاندان ایجاد کنید.");
      const values = await personInput(input, tx, operation === "update-person" ? workspace.people.find((p) => p.id === id) : undefined);
      let saved: Person;
      const relationType = input.relationType as DirectRelation | "sibling" | "child" | undefined;
      const targetId = input.targetId ? String(input.targetId) : undefined;
      if (operation === "create-person") {
        const newId = typeof input.newPersonId === "string" && uuidPattern.test(input.newPersonId) ? input.newPersonId : crypto.randomUUID();
        saved = { ...values, id: newId, createdAt: new Date(), updatedAt: new Date() } as unknown as Person;
        const tentative: Workspace = { ...workspace, people: [...workspace.people, saved] };
        let next: Workspace = tentative;
        if (targetId && relationType) { const result = connect(tentative, saved.id, targetId, relationType); if (result.error) throw new Error(result.error); next = result.workspace; }
        const added = next.relations.filter((r) => !workspace.relations.some((old) => old.id === r.id));
        await tx.insert(people).values({ ...values, id: newId });
        if (added.length) await tx.insert(relations).values(added);
        workspace = next; message = `${saved.firstName} ${saved.lastName} به خاندان اضافه شد.`;
      } else {
        const [row] = await tx.update(people).set({ ...values, updatedAt: new Date() }).where(eq(people.id, id)).returning();
        if (!row) throw new Error("عضو پیدا نشد.");
        saved = { ...row, createdAt: row.createdAt.toISOString(), updatedAt: row.updatedAt.toISOString() }; workspace.people = workspace.people.map((p) => p.id === id ? saved : p); message = "اطلاعات عضو به‌روز شد.";
        if (targetId && relationType) { const result = connect(workspace, saved.id, targetId, relationType); if (result.error) throw new Error(result.error); const added = result.workspace.relations.filter((r) => !workspace.relations.some((old) => old.id === r.id)); workspace = result.workspace; if (added.length) await tx.insert(relations).values(added); }
      }
    } else if (operation === "delete-person") {
      const person = workspace.people.find((p) => p.id === id); if (!person) throw new Error("عضو پیدا نشد.");
      await tx.delete(people).where(eq(people.id, id));
      workspace.people = workspace.people.filter((p) => p.id !== id); workspace.relations = workspace.relations.filter((r) => r.fromId !== id && r.toId !== id); workspace.media = workspace.media.map((m) => m.personId === id ? { ...m, personId: null } : m);
      if (workspace.centerPersonId === id) workspace.centerPersonId = null; message = "عضو و پیوندهای مستقیم او حذف شدند.";
    } else if (operation === "add-relation") {
      const source = workspace.people.find((p) => p.id === String(input.sourceId)), target = workspace.people.find((p) => p.id === String(input.targetId));
      if (!source || !target) throw new Error("هر دو عضو را انتخاب کنید.");
      const result = connect(workspace, source.id, target.id, input.type as DirectRelation | "sibling" | "child"); if (result.error) throw new Error(result.error);
      const added = result.workspace.relations.filter((r) => !workspace.relations.some((old) => old.id === r.id));
      await tx.insert(relations).values(added); workspace = result.workspace; message = "پیوند خانوادگی ثبت شد.";
    } else if (operation === "delete-relation") {
      if (!workspace.relations.some((r) => r.id === id)) throw new Error("پیوند پیدا نشد.");
      await tx.delete(relations).where(eq(relations.id, id)); workspace.relations = workspace.relations.filter((r) => r.id !== id); message = "پیوند حذف شد؛ اعضا به فهرست آزاد بازگشتند.";
    } else if (operation === "set-center") {
      if (id && !workspace.people.some((p) => p.id === id)) throw new Error("عضو پیدا نشد.");
      workspace.centerPersonId = id || null; message = id ? "فرد محوری انتخاب شد." : "فرد محوری لغو شد.";
    } else if (operation === "set-active-clan") {
      if (id && !workspace.clans.some((c) => c.id === id)) throw new Error("خاندان پیدا نشد.");
      workspace.activeClanId = id || null; message = "خاندان انتخاب شد.";
    } else if (operation === "repair-clan") {
      if (id && !workspace.clans.some((c) => c.id === id)) throw new Error("خاندان پیدا نشد.");
      const issues = diagnose(workspace, id || undefined).filter((i) => i.severity === "error" && i.relationIds), ids = issues.flatMap((i) => i.relationIds ?? []);
      const valid = workspace.relations.filter((r) => !ids.includes(r.id));
      for (const r of valid) { const source = workspace.people.find((p) => p.id === r.fromId), target = workspace.people.find((p) => p.id === r.toId); if (!source || !target) continue; const error = validateNewRelation(source, target, r.type, valid.filter((x) => x.id !== r.id)); if (error) throw new Error("ترمیم خودکار انجام نشد؛ پیوندها را دستی بررسی کنید."); }
      if (ids.length) { const clanIds = [...new Set(workspace.relations.filter((r) => ids.includes(r.id)).map((r) => r.clanId))]; for (const clanId of clanIds) await tx.delete(relations).where(eq(relations.clanId, clanId)); await tx.insert(relations).values(valid); }
      workspace.relations = valid; message = ids.length ? `${new Set(ids).size} پیوند ناسازگار حذف شد. اطلاعات افراد حفظ شد.` : "بررسی انجام شد؛ پیوند ناسازگاری یافت نشد.";
    } else throw new Error("دستور پشتیبانی نمی‌شود.");
    if (["create-person", "update-person", "add-relation", "delete-person", "repair-clan"].includes(operation)) { const errors = diagnose(workspace); if (errors.some((i) => i.severity === "error")) throw new Error("این تغییر یک ناسازگاری ایجاد می‌کند؛ عملیات ذخیره نشد."); }
    await tx.insert(preferences).values({ id: "personal", centerPersonId: workspace.centerPersonId, activeClanId: workspace.activeClanId ?? null }).onConflictDoUpdate({ target: preferences.id, set: { centerPersonId: workspace.centerPersonId, activeClanId: workspace.activeClanId ?? null, updatedAt: new Date() } });
    return { workspace: await loadWorkspace(tx), message };
  });
}
