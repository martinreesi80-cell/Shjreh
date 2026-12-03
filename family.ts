import type { FamilyConnection, Person, Relation, RelationType, Workspace, DirectRelation } from "./types";
import { fullName } from "./types";
export const relationTitles: Record<RelationType, string> = { father: "پدر", mother: "مادر", spouse: "همسر", sibling: "خواهر و برادر", child: "فرزند" };
export const relationOptions: { type: RelationType; label: string; gender?: "male" | "female" }[] = [{ type: "father", label: "پدر", gender: "male" }, { type: "mother", label: "مادر", gender: "female" }, { type: "sibling", label: "خواهر / برادر" }, { type: "child", label: "پسر / دختر" }, { type: "spouse", label: "همسر" }];
export function parentsOf(id: string, relations: Relation[]): Relation[] { return relations.filter((r) => r.toId === id && r.type !== "spouse"); }
export function childrenOf(id: string, relations: Relation[]): Relation[] { return relations.filter((r) => r.fromId === id && r.type !== "spouse"); }
export function spousesOf(id: string, relations: Relation[]): Relation[] { return relations.filter((r) => r.type === "spouse" && (r.fromId === id || r.toId === id)); }
export function siblingIds(id: string, relations: Relation[]): string[] {
  const parentIds = parentsOf(id, relations).map((r) => r.fromId);
  return [...new Set(relations.filter((r) => r.type !== "spouse" && parentIds.includes(r.fromId) && r.toId !== id).map((r) => r.toId))];
}
export function ancestorsOf(id: string, relations: Relation[]): Set<string> { const found = new Set<string>(), queue = [id]; while (queue.length) { const current = queue.shift()!; for (const r of parentsOf(current, relations)) if (!found.has(r.fromId)) { found.add(r.fromId); queue.push(r.fromId); } } return found; }
export function descendantsOf(id: string, relations: Relation[]): Set<string> { const found = new Set<string>(), queue = [id]; while (queue.length) { const current = queue.shift()!; for (const r of childrenOf(current, relations)) if (!found.has(r.toId)) { found.add(r.toId); queue.push(r.toId); } } return found; }
export function eligibleFor(source: Person, type: RelationType, target: Person, allRelations: Relation[]): boolean {
  if (source.id === target.id || source.clanId !== target.clanId) return false;
  const linked = (other: string) => allRelations.some((r) => r.fromId === source.id && r.toId === other || r.toId === source.id && r.fromId === other);
  if (type === "spouse") return source.gender !== target.gender && !linked(target.id) && !ancestorsOf(source.id, allRelations).has(target.id) && !descendantsOf(source.id, allRelations).has(target.id);
  if (linked(target.id) || ancestorsOf(source.id, allRelations).has(target.id) || ancestorsOf(target.id, allRelations).has(source.id) || descendantsOf(source.id, allRelations).has(target.id) || descendantsOf(target.id, allRelations).has(source.id)) return false;
  return !spousesOf(source.id, allRelations).some((r) => r.fromId === target.id || r.toId === target.id) && !siblingIds(source.id, allRelations).includes(target.id);
}
export function validateNewRelation(source: Person, target: Person, type: Relation["type"], allRelations: Relation[]): string | null {
  if (!["father", "mother", "spouse"].includes(type)) return "نوع پیوند معتبر نیست.";
  if (source.clanId !== target.clanId) return "هر دو عضو باید در یک خاندان باشند.";
  if (source.id === target.id) return "یک فرد نمی‌تواند پیوندی با خودش داشته باشد.";
  if (!eligibleFor(source, type, target, allRelations)) return "این پیوند با روابط موجود سازگار نیست؛ ابتدا پیوند قبلی را حذف کنید.";
  if (type !== "spouse" && source.gender !== (type === "father" ? "male" : "female")) return "برای پدر، مرد و برای مادر، زن را انتخاب کنید.";
  if (type === "spouse" && source.gender === target.gender) return "همسر باید از جنس مخالف انتخاب شود.";
  if (allRelations.some((r) => r.type === type && (type === "spouse" ? r.fromId === source.id && r.toId === target.id || r.toId === source.id && r.fromId === target.id : r.fromId === source.id && r.toId === target.id))) return "این پیوند قبلاً ثبت شده است.";
  return null;
}
export function connect(workspace: Workspace, sourceId: string, targetId: string, type: RelationType): { workspace: Workspace; error: string | null } {
  const source = workspace.people.find((p) => p.id === sourceId), target = workspace.people.find((p) => p.id === targetId);
  if (!source || !target) return { workspace, error: "عضو مورد نظر پیدا نشد." };
  if (type === "sibling") {
    if (siblingIds(sourceId, workspace.relations).includes(targetId)) return { workspace, error: "این دو نفر از قبل خواهر یا برادر ثبت شده‌اند." };
    const father = workspace.people.find((p) => p.gender === "male" && eligibleFor(p, "father", source, workspace.relations) && eligibleFor(p, "father", target, workspace.relations));
    const mother = workspace.people.find((p) => p.gender === "female" && eligibleFor(p, "mother", source, workspace.relations) && eligibleFor(p, "mother", target, workspace.relations));
    if (!father && !mother) return { workspace, error: "برای ثبت خواهر و برادر، ابتدا پدر یا مادر مشترک را اضافه و پیوند دهید." };
    const next: Workspace = { ...workspace, relations: [...workspace.relations] };
    if (father) next.relations.push({ id: crypto.randomUUID(), clanId: source.clanId, fromId: father.id, toId: source.id, type: "father" }, { id: crypto.randomUUID(), clanId: source.clanId, fromId: father.id, toId: target.id, type: "father" });
    if (mother) next.relations.push({ id: crypto.randomUUID(), clanId: source.clanId, fromId: mother.id, toId: source.id, type: "mother" }, { id: crypto.randomUUID(), clanId: source.clanId, fromId: mother.id, toId: target.id, type: "mother" });
    return { workspace: next, error: null };
  }
  const error = validateNewRelation(source, target, type as DirectRelation, workspace.relations);
  return { workspace: { ...workspace, relations: [...workspace.relations, ...(error ? [] : [{ id: crypto.randomUUID(), clanId: source.clanId, fromId: source.id, toId: target.id, type: type as DirectRelation }])] }, error };
}
export function labelsBetween(from: Person, to: Person, workspace: Workspace): string[] {
  if (from.id === to.id) return ["خود شخص"];
  const { people, relations } = workspace, byId = new Map(people.map((p) => [p.id, p]));
  const parents = (id: string) => parentsOf(id, relations).map((r) => byId.get(r.fromId)!).filter(Boolean);
  const children = (id: string) => childrenOf(id, relations).map((r) => byId.get(r.toId)!).filter(Boolean);
  const spouses = (id: string) => spousesOf(id, relations).map((r) => byId.get(r.fromId === id ? r.toId : r.fromId)!).filter(Boolean);
  const siblings = (id: string) => siblingIds(id, relations).map((id) => byId.get(id)!).filter(Boolean);
  const result = (labels: string[]) => [...new Set(labels)];
  if (parents(from.id).some((p) => p.id === to.id)) return [to.gender === "male" ? "پدر" : "مادر"];
  if (children(from.id).some((p) => p.id === to.id)) return [to.gender === "male" ? "پسر" : "دختر"];
  if (siblings(from.id).some((p) => p.id === to.id)) return [to.gender === "male" ? "برادر" : "خواهر"];
  const directSiblingSpouses = siblings(from.id).flatMap((p) => spouses(p.id));
  if (directSiblingSpouses.some((p) => p.id === to.id)) return [to.gender === "male" ? "شوهرخواهر" : "زن برادر"];
  if (parents(from.id).flatMap((p) => parents(p.id)).some((p) => p.id === to.id)) return [to.gender === "male" ? "پدربزرگ" : "مادربزرگ"];
  if (children(from.id).flatMap((p) => children(p.id)).some((p) => p.id === to.id)) return [to.gender === "male" ? "نوهٔ پسر" : "نوهٔ دختر"];
  const auntsUncles = parents(from.id).flatMap((p) => siblings(p.id));
  const sideFor = (relative: Person) => { const parent = parents(from.id).find((p) => parents(relative.id).some((gp) => parents(p.id).some((parentOfParent) => parentOfParent.id === gp.id))); const paternal = !!parent && relations.some((r) => r.type === "father" && r.fromId === from.id && r.toId === parent.id); return paternal ? "عمو" : "خاله"; };
  if (auntsUncles.some((p) => p.id === to.id)) { const relative = auntsUncles.find((p) => p.id === to.id)!; const side = sideFor(relative); return [to.gender === "male" ? side : side === "عمو" ? "عمه" : "خاله"]; }
  const uncle = auntsUncles.find((p) => spouses(p.id).some((s) => s.id === to.id));
  if (uncle) { const side = sideFor(uncle); return [to.gender === "male" ? side === "عمو" ? "شوهرعمه" : "زن دایی" : side === "عمو" ? "زن عمو" : "شوهرخاله"]; }
  const niblings = children(from.id).flatMap((p) => siblings(p.id));
  if (niblings.some((p) => p.id === to.id)) return [to.gender === "male" ? "برادرزاده" : "خواهرزاده"];
  const cousinParent = auntsUncles.find((p) => children(p.id).some((c) => c.id === to.id));
  if (cousinParent) { const side = sideFor(cousinParent); return result([to.gender === "male" ? side === "عمو" ? "پسرعمو" : "پسردایی" : side === "عمو" ? "دخترعمه" : "دختر دایی", ...(spouses(from.id).some((p) => p.id === to.id) ? [to.gender === "male" ? "شوهر" : "زن"] : [])]); }
  if (spouses(from.id).some((p) => p.id === to.id)) return [to.gender === "male" ? "شوهر" : "زن"];
  if (spouses(from.id).flatMap((p) => parents(p.id)).some((p) => p.id === to.id)) return [to.gender === "male" ? "پدرشوهر" : "مادرشوهر"];
  if (children(from.id).flatMap((p) => spouses(p.id)).some((p) => p.id === to.id)) return [to.gender === "male" ? "پدرزن" : "مادرزن"];
  if (children(from.id).flatMap((p) => children(p.id)).some((p) => p.id === to.id)) return [to.gender === "male" ? "نوهٔ پسر" : "نوهٔ دختر"];
  if (children(from.id).flatMap((p) => spouses(p.id)).some((p) => p.id === to.id)) return [to.gender === "male" ? "داماد" : "عروس"];
  const spouseSiblings = spouses(from.id).flatMap((p) => siblings(p.id));
  if (spouseSiblings.some((p) => p.id === to.id)) return [to.gender === "male" ? "برادرزن" : "خواهرشوهر"];
  const siblingSpouses = siblings(from.id).flatMap((p) => spouses(p.id));
  if (siblingSpouses.some((p) => p.id === to.id)) return [to.gender === "male" ? "شوهرخواهر" : "زن برادر"];
  if (children(from.id).flatMap((p) => siblings(p.id).flatMap((s) => spouses(s.id))).some((p) => p.id === to.id)) return [to.gender === "male" ? "شوهرخواهرزاده" : "زن برادرزاده"];
  if (from.gender === "male" && spouses(from.id).flatMap((p) => spouses(p.id)).some((p) => p.id === to.id)) return ["جاری"];
  if (from.gender === "female" && spouses(from.id).flatMap((p) => spouses(p.id)).some((p) => p.id === to.id)) return ["با‌جناق"];
  return [`${to.gender === "male" ? "مرد" : "زن"}${fullName(from)}`, "عضو خانواده"];
}
export function connectionsFor(person: Person, workspace: Workspace): FamilyConnection[] { return workspace.people.filter((p) => p.id !== person.id && p.clanId === person.clanId).map((p) => { const labels = labelsBetween(person, p, workspace); return { person: p, relation: labels[0], labels }; }).sort((a, b) => a.person.firstName.localeCompare(b.person.firstName, "fa")); }
export function centerRelation(person: Person, workspace: Workspace): string | null { const center = workspace.people.find((p) => p.id === workspace.centerPersonId); return center ? labelsBetween(center, person, workspace)[0] : null; }
export function freeMembers(person: Person, workspace: Workspace): Person[] { return workspace.people.filter((p) => p.id !== person.id && p.clanId === person.clanId && !workspace.relations.some((r) => r.fromId === p.id || r.toId === p.id)); }
export interface Diagnostic { id: string; severity: "error" | "warning"; title: string; description: string; relationIds?: string[]; personIds?: string[]; }
export function diagnose(workspace: Workspace, clanId?: string): Diagnostic[] {
  const issues: Diagnostic[] = [];
  for (const p of workspace.people.filter((p) => !clanId || p.clanId === clanId)) {
    if (!p.isAlive && !p.deathDate) issues.push({ id: `death-${p.id}`, severity: "warning", title: "تاریخ فوت ثبت نشده", description: `تاریخ فوت ${fullName(p)} را تکمیل کنید.`, personIds: [p.id] });
    if (p.birthDate && p.deathDate) { const b = Number(p.birthDate.slice(0, 6).replace(/^-/, "")) * (p.birthEra === "BCE" ? -1 : 1), d = Number(p.deathDate.slice(0, 6).replace(/^-/, "")) * (p.deathEra === "BCE" ? -1 : 1); if (b > d) issues.push({ id: `date-${p.id}`, severity: "error", title: "تاریخ تولد و فوت ناسازگار", description: `تاریخ فوت ${fullName(p)} قبل از تولد اوست.`, personIds: [p.id] }); }
    for (const r of workspace.relations.filter((r) => r.fromId === p.id || r.toId === p.id)) { const source = workspace.people.find((x) => x.id === r.fromId), target = workspace.people.find((x) => x.id === r.toId); if (source && target && validateNewRelation(source, target, r.type, workspace.relations.filter((x) => x.id !== r.id))) issues.push({ id: `relation-${r.id}`, severity: "error", title: "پیوند خانوادگی ناسازگار", description: `پیوند «${relationTitles[r.type]}» میان ${fullName(source)} و ${fullName(target)} نیاز به بررسی دارد.`, relationIds: [r.id], personIds: [source.id, target.id] }); }
  }
  return issues;
}
export const genderLabel = (gender: Person["gender"]) => gender === "male" ? "مرد" : "زن";
