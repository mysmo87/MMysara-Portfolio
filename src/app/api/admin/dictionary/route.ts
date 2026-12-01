import { connection } from "next/server";
import { createDictionaryEntry, listDictionary, type DictionaryInput } from "@/server/kb/dictionary-store";
import { KbError } from "@/server/kb/documents";
import { readJson, withAdmin } from "@/server/kb/http";
import { CATEGORIES } from "@/server/kb/sanitize/categories";

export async function GET(request: Request) {
  await connection();
  return withAdmin(request, "dictionary:read", async () => ({
    entries: await listDictionary(),
    categories: Object.entries(CATEGORIES).map(([id, c]) => ({ id, label: c.label, replacement: c.replacement })),
  }));
}

export async function POST(request: Request) {
  return withAdmin(request, "dictionary:write", async ({ user }) => {
    const input = await readJson<DictionaryInput>(request);
    try {
      return { id: await createDictionaryEntry(input, { id: user.id, email: user.email, role: user.role }) };
    } catch (err) {
      throw new KbError((err as Error).message);
    }
  });
}
