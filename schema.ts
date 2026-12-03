import { pgTable, uuid, text, boolean, timestamp, jsonb, index } from "drizzle-orm/pg-core";
import type { Calendar, Era, Gender, MediaKind, DirectRelation } from "@/lib/types";

export const clans = pgTable("clans", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  color: text("color").notNull().default("sage"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
export const people = pgTable("people", {
  id: uuid("id").defaultRandom().primaryKey(),
  clanId: uuid("clan_id").notNull().references(() => clans.id, { onDelete: "cascade" }),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  gender: text("gender").$type<Gender>().notNull().default("male"),
  birthDate: text("birth_date"),
  deathDate: text("death_date"),
  birthCalendar: text("birth_calendar").$type<Calendar>().notNull().default("jalali"),
  deathCalendar: text("death_calendar").$type<Calendar>().notNull().default("jalali"),
  birthEra: text("birth_era").$type<Era>().notNull().default("AD"),
  deathEra: text("death_era").$type<Era>().notNull().default("AD"),
  birthApproximate: boolean("birth_approximate").notNull().default(false),
  deathApproximate: boolean("death_approximate").notNull().default(false),
  isAlive: boolean("is_alive").notNull().default(true),
  historical: boolean("historical").notNull().default(false),
  birthPlace: text("birth_place").notNull().default(""),
  bio: text("bio").notNull().default(""),
  interests: jsonb("interests").$type<string[]>().notNull().default([]),
  photoId: uuid("photo_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (table) => [index("people_clan_idx").on(table.clanId)]);
export const relations = pgTable("relations", {
  id: uuid("id").defaultRandom().primaryKey(),
  clanId: uuid("clan_id").notNull().references(() => clans.id, { onDelete: "cascade" }),
  fromId: uuid("from_id").notNull().references(() => people.id, { onDelete: "cascade" }),
  toId: uuid("to_id").notNull().references(() => people.id, { onDelete: "cascade" }),
  type: text("type").$type<DirectRelation>().notNull(),
}, (table) => [index("relations_clan_idx").on(table.clanId)]);
export const media = pgTable("media", {
  id: uuid("id").defaultRandom().primaryKey(),
  clanId: uuid("clan_id").notNull().references(() => clans.id, { onDelete: "cascade" }),
  personId: uuid("person_id").references(() => people.id, { onDelete: "set null" }),
  kind: text("kind").$type<MediaKind>().notNull(),
  filename: text("filename").notNull(),
  mimeType: text("mime_type").notNull(),
  data: text("data").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
export const preferences = pgTable("preferences", {
  id: text("id").primaryKey(),
  centerPersonId: uuid("center_person_id"),
  activeClanId: uuid("active_clan_id").references(() => clans.id, { onDelete: "set null" }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
