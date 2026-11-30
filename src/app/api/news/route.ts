import { connection } from "next/server";
import { getNews } from "@/server/news/service";

/**
 * Intelligence News feed for the ticker.
 * Returns only headlines retrieved from configured sources, the last
 * verified headlines with their timestamp, or a clear unavailable state.
 */
export async function GET() {
  await connection();
  const data = await getNews();
  return Response.json(data, {
    headers: { "Cache-Control": "no-store" },
  });
}
