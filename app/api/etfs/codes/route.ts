import { readFile } from "node:fs/promises";
import path from "node:path";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DB = path.join(process.cwd(), "db.json");

/** db.json 支持 ["510300", ...] 或 {"codes": [...]}。 */
async function loadCodes(): Promise<string[]> {
  try {
    const json = JSON.parse(await readFile(DB, "utf8"));
    const codes = Array.isArray(json) ? json : json.codes ?? [];
    return codes.map((c: unknown) => String(c).trim()).filter((c: string) => /^\d{6}$/.test(c));
  } catch {
    return [];
  }
}

export async function GET() {
  return Response.json({ codes: await loadCodes() });
}
