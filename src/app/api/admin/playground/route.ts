import { solutionBySlug } from "@/content/solutions";
import { can } from "@/server/kb/auth/rbac";
import { KbError } from "@/server/kb/documents";
import { readJson, withAdmin } from "@/server/kb/http";
import { runPlayground } from "@/server/kb/rag/playground";

export async function POST(request: Request) {
  return withAdmin(request, "playground:use", async ({ user, clientHash }) => {
    const body = await readJson<{ question?: string; history?: { role: "user" | "assistant"; content: string }[]; solution?: string; scope?: string; generate?: boolean; domains?: string[] }>(request);
    const question = String(body.question ?? "").trim().slice(0, 2000);
    if (!question) throw new KbError("Enter a question.");
    const history = (body.history ?? [])
      .slice(-10)
      .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
      .map((m) => ({ role: m.role, content: m.content.slice(0, 4000) }));
    const solution = body.solution ? solutionBySlug(body.solution) : undefined;
    return runPlayground(
      {
        question,
        history,
        solution: solution ? { slug: solution.slug, name: solution.name } : undefined,
        scope: body.scope === "published" ? "published" : "all",
        generate: body.generate !== false,
        filters: body.domains?.length ? { domains: body.domains.slice(0, 6) } : undefined,
      },
      { canSeeOriginal: can(user.role, "documents:original"), clientHash },
    );
  });
}
