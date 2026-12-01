import { connection } from "next/server";
import { can } from "@/server/kb/auth/rbac";
import { kbConfig } from "@/server/kb/config";
import { DOCUMENT_CATEGORIES, KbError, listDocuments, uploadDocument, type DocumentCategory } from "@/server/kb/documents";
import { withAdmin } from "@/server/kb/http";

export async function GET(request: Request) {
  await connection();
  return withAdmin(request, "documents:read", async ({ user }) => ({ documents: await listDocuments(can(user.role, "documents:original")) }));
}

/** Bulk upload (multipart/form-data): files[], category, replaces (optional). */
export async function POST(request: Request) {
  return withAdmin(request, "documents:upload", async ({ user }) => {
    const form = await request.formData().catch(() => null);
    if (!form) throw new KbError("Expected a multipart upload.");
    const category = String(form.get("category") ?? "proposal") as DocumentCategory;
    if (!(category in DOCUMENT_CATEGORIES)) throw new KbError("Unknown document category.");
    const replaces = form.get("replaces") ? String(form.get("replaces")) : null;
    const files = form.getAll("files").filter((f): f is File => f instanceof File);
    const { maxFilesPerUpload } = kbConfig().limits;
    if (!files.length) throw new KbError("No files were provided.");
    if (files.length > maxFilesPerUpload) throw new KbError(`Upload at most ${maxFilesPerUpload} files at a time.`);
    if (replaces && files.length !== 1) throw new KbError("Upload exactly one file when adding a new version.");
    const actor = { id: user.id, email: user.email, role: user.role };
    const results = [];
    for (const file of files) {
      results.push(await uploadDocument({ name: file.name, data: Buffer.from(await file.arrayBuffer()) }, { category, replacesDocumentId: replaces }, actor));
    }
    return { results };
  });
}
