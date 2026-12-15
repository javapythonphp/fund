import { readFile } from "node:fs/promises";
import path from "node:path";
import { runEtfScript } from "@/lib/run_etf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DB = path.join(process.cwd(), "db.json");
const CONCURRENCY = 4;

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
  const codes = await loadCodes();
  const items: unknown[] = [];
  const errors: { code: string; error: string }[] = [];

  for (let i = 0; i < codes.length; i += CONCURRENCY) {
    const chunk = codes.slice(i, i + CONCURRENCY);
    const results = await Promise.all(
      chunk.map(async (code) => {
        try {
          const r = await runEtfScript(code);
          if (r.error) throw new Error(r.error);
          return r;
        } catch (err) {
          errors.push({ code, error: (err as Error).message });
          return null;
        }
      })
    );
    items.push(...results.filter(Boolean));
  }

  return Response.json({ items, errors });
}
