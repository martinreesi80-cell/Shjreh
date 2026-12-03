import { db } from "@/db";
import { media, people } from "@/db/schema";
import { eq } from "drizzle-orm";
import { uuidPattern } from "@/lib/store";
export const dynamic = "force-dynamic";
type Context = { params: Promise<{ id: string }> };
export async function GET(request: Request, context: Context) {
  const { id } = await context.params;
  if (!uuidPattern.test(id)) return new Response("Invalid media", { status: 400 });
  const [item] = await db.select().from(media).where(eq(media.id, id));
  if (!item) return new Response("Not found", { status: 404 });
  const buffer = Buffer.from(item.data, "base64");
  const headers: Record<string, string> = { "Content-Type": item.mimeType, "Cache-Control": "private, max-age=3600", "Accept-Ranges": "bytes", "X-Content-Type-Options": "nosniff" };
  const range = request.headers.get("range");
  if (range) {
    const match = /^bytes=(\d+)-(\d*)$/.exec(range);
    if (!match) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${buffer.length}` } });
    const start = Number(match[1]), end = match[2] ? Math.min(Number(match[2]), buffer.length - 1) : buffer.length - 1;
    if (start >= buffer.length || start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${buffer.length}` } });
    headers["Content-Range"] = `bytes ${start}-${end}/${buffer.length}`;
    headers["Content-Length"] = String(end - start + 1);
    return new Response(new Uint8Array(buffer.subarray(start, end + 1)), { status: 206, headers });
  }
  headers["Content-Length"] = String(buffer.length);
  return new Response(new Uint8Array(buffer), { headers });
}
export async function DELETE(_request: Request, context: Context) {
  const { id } = await context.params;
  if (!uuidPattern.test(id)) return Response.json({ error: "شناسه معتبر نیست." }, { status: 400 });
  const [item] = await db.delete(media).where(eq(media.id, id)).returning({ id: media.id });
  if (!item) return Response.json({ error: "رسانه پیدا نشد." }, { status: 404 });
  await db.update(people).set({ photoId: null, updatedAt: new Date() }).where(eq(people.photoId, id));
  return Response.json({ ok: true });
}
