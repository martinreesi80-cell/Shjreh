import { loadWorkspace, mutateWorkspace, uuidPattern } from "@/lib/store";
import { executeCommand } from "@/lib/commands";
import { diagnose } from "@/lib/family";
export const dynamic = "force-dynamic";
export async function POST(request: Request) {
  try {
    const input = await request.json();
    if (typeof input.command !== "string" || !input.command.trim() || input.command.length > 2000) return Response.json({ error: "دستور معتبر و کمتر از ۲۰۰۰ نویسه وارد کنید." }, { status: 400 });
    const clanId = typeof input.clanId === "string" && uuidPattern.test(input.clanId) ? input.clanId : undefined;
    const workspace = await loadWorkspace();
    if (input.command.includes("بررسی") || input.command.includes("رفع")) {
      const clan = workspace.clans.find((c) => c.id === clanId) ?? workspace.clans.find((c) => c.id === workspace.activeClanId);
      const issues = diagnose(workspace, clan?.id);
      const result = await mutateWorkspace({ operation: "repair-clan", id: clan?.id ?? "" });
      return Response.json({ ...result, message: `${result.message} ${issues.filter((i) => i.severity === "warning").length} مورد نیازمند تکمیل اطلاعات است.` });
    }
    return Response.json(await executeCommand(input.command, workspace, clanId));
  } catch (error) {
    const message = error instanceof Error && !/query|relation|database/i.test(error.message) ? error.message : "اجرای دستور ممکن نشد؛ دوباره تلاش کنید.";
    return Response.json({ error: message }, { status: 400 });
  }
}
