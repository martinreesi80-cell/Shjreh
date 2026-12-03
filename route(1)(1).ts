import { db } from "@/db";
import { media, people } from "@/db/schema";
import { eq } from "drizzle-orm";
import { uuidPattern } from "@/lib/store";
export const dynamic = "force-dynamic";
const allowed: Record<string, string[]> = {
  image: ["image/jpeg", "image/png", "image/webp", "image/gif"],
  audio: ["audio/mpeg", "audio/mp3", "audio/wav", "audio/x-wav", "audio/ogg", "audio/mp4", "audio/flac", "audio/webm"],
  video: ["video/mp4", "video/webm", "video/quicktime", "video/ogg"],
};
export async function POST(request: Request) {
  try {
    const form = await request.formData(), file = form.get("file"), clanId = String(form.get("clanId") ?? ""), personId = String(form.get("personId") ?? "");
    if (!uuidPattern.test(clanId)) return Response.json({ error: "خاندان معتبر نیست." }, { status: 400 });
    if (!(file instanceof File)) return Response.json({ error: "فایلی انتخاب نشده است." }, { status: 400 });
    const kind = Object.keys(allowed).find((k) => allowed[k].includes(file.type)) as "image" | "audio" | "video" | undefined;
    if (!kind) return Response.json({ error: "فرمت JPG، PNG، WebP، GIF، MP3، WAV، MP4 یا WebM را انتخاب کنید." }, { status: 400 });
    const max = kind === "image" ? 10 : 30;
    if (!file.size || file.size > max * 1024 * 1024) return Response.json({ error: `حجم فایل باید کمتر از ${max} مگابایت باشد.` }, { status: 400 });
    if (personId && !uuidPattern.test(personId)) return Response.json({ error: "عضو معتبر نیست." }, { status: 400 });
    if (personId) {
      const [person] = await db.select({ id: people.id, clanId: people.clanId }).from(people).where(eq(people.id, personId));
      if (!person || person.clanId !== clanId) return Response.json({ error: "عضو پیدا نشد." }, { status: 404 });
    }
    const data = Buffer.from(await file.arrayBuffer()).toString("base64");
    const [item] = await db.insert(media).values({ clanId, personId: personId || null, kind: kind === "image" ? "photo" : kind, filename: file.name.slice(0, 255), mimeType: file.type, data }).returning({ id: media.id, clanId: media.clanId, personId: media.personId, kind: media.kind, filename: media.filename, mimeType: media.mimeType, createdAt: media.createdAt });
    return Response.json(item, { status: 201 });
  } catch (error) { console.error("Upload failed", error); return Response.json({ error: "بارگذاری انجام نشد؛ حجم و فرمت فایل را بررسی کنید." }, { status: 500 }); }
}
