import { loadWorkspace, mutateWorkspace } from "@/lib/store";
export const dynamic = "force-dynamic";
export async function GET() {
  try { return Response.json(await loadWorkspace()); }
  catch (error) { console.error("Workspace load failed", error); return Response.json({ error: "بارگذاری اطلاعات ممکن نشد. دوباره تلاش کنید." }, { status: 500 }); }
}
export async function POST(request: Request) {
  try {
    const input = await request.json();
    if (!input || typeof input !== "object" || Array.isArray(input)) return Response.json({ error: "درخواست معتبر نیست." }, { status: 400 });
    return Response.json(await mutateWorkspace(input));
  } catch (error) {
    const message = error instanceof Error ? error.message : "ذخیره‌سازی انجام نشد.";
    console.error("Workspace update failed", message);
    return Response.json({ error: message.includes("relation") || message.includes("violates") || message.includes("query") ? "ذخیره‌سازی انجام نشد؛ دوباره تلاش کنید." : message }, { status: 400 });
  }
}
