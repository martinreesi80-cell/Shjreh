export type Gender = "male" | "female";
export type Calendar = "gregorian" | "jalali" | "hijri";
export type Era = "AD" | "BCE";
export type DirectRelation = "father" | "mother" | "spouse";
export type RelationType = DirectRelation | "sibling" | "child";
export type MediaKind = "photo" | "audio" | "video";

export interface Clan {
  id: string;
  name: string;
  description: string;
  color: string;
  createdAt: string;
}
export interface Person {
  id: string;
  clanId: string;
  firstName: string;
  lastName: string;
  gender: Gender;
  birthDate: string | null;
  deathDate: string | null;
  birthCalendar: Calendar;
  deathCalendar: Calendar;
  birthEra: Era;
  deathEra: Era;
  birthApproximate: boolean;
  deathApproximate: boolean;
  isAlive: boolean;
  historical: boolean;
  birthPlace: string;
  bio: string;
  interests: string[];
  photoId: string | null;
  createdAt: string;
  updatedAt: string;
}
export interface Relation {
  id: string;
  clanId: string;
  fromId: string;
  toId: string;
  type: DirectRelation;
}
export interface MediaItem {
  id: string;
  clanId: string;
  personId: string | null;
  kind: MediaKind;
  filename: string;
  mimeType: string;
  createdAt: string;
}
export interface Workspace {
  clans: Clan[];
  people: Person[];
  relations: Relation[];
  media: MediaItem[];
  centerPersonId: string | null;
  activeClanId?: string | null;
}
export interface FamilyConnection {
  person: Person;
  relation: string;
  labels: string[];
}
export const emptyWorkspace: Workspace = { clans: [], people: [], relations: [], media: [], centerPersonId: null, activeClanId: null };
export const fullName = (person: Person) => `${person.firstName} ${person.lastName}`.trim();
export const initials = (person: Person) => `${person.firstName.charAt(0)}${person.lastName.charAt(0)}`;
export const INTERESTS = ["کتاب و مطالعه", "موسیقی", "سفر", "طبیعت", "هنر", "ورزش", "عکاسی", "فیلم", "تاریخ", "خوش‌نویسی", "باغبانی", "آشپزی", "شعر", "نجوم", "صنایع دستی"];
