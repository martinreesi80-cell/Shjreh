import KhandanApp from "@/components/khandan-app";
import { loadWorkspace } from "@/lib/store";
import { emptyWorkspace } from "@/lib/types";
export const dynamic = "force-dynamic";
export default async function HomePage() {
  let workspace = emptyWorkspace;
  try { workspace = await loadWorkspace(); }
  catch (error) { console.warn("Workspace is not yet available", error instanceof Error ? error.message : error); }
  return <KhandanApp initialWorkspace={workspace} />;
}
