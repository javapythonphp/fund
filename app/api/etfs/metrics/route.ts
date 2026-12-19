import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const run = promisify(execFile);
const SCRIPT = path.join(process.cwd(), "etf_ma_ratio.py");
const DB = path.join(process.cwd(), "db.json");
const CONCURRENCY = 4;

type EtfMetric = {
  code: string;
  name: string;
  ma250: number;
  price: number;
  ratio: number;
  percentile: number | null;
  src: string;
};

async function runEtfScript(code: string): Promise<EtfMetric> {
  const bins = [process.env.PYTHON, "python", "py", "python3"].filter(Boolean) as string[];
  let lastErr: unknown;

  for (const bin of bins) {
    try {
      const { stdout } = await run(bin, [SCRIPT, code], {
        timeout: 60_000,
        windowsHide: true,
        maxBuffer: 1 << 20,
        encoding: "utf8",
      });
      return JSON.parse(stdout.trim().split("\n").pop() ?? "");
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr ?? new Error("找不到可用的 python");
}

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
  const items: EtfMetric[] = [];
  const errors: { code: string; error: string }[] = [];

  for (let i = 0; i < codes.length; i += CONCURRENCY) {
    const chunk = codes.slice(i, i + CONCURRENCY);
    const results = await Promise.all(
      chunk.map(async (code) => {
        try {
          const r = await runEtfScript(code);
          if ((r as { error?: string }).error) throw new Error((r as { error?: string }).error);
          return r;
        } catch (err) {
          errors.push({ code, error: (err as Error).message });
          return null;
        }
      })
    );
    items.push(...results.filter((r): r is EtfMetric => r !== null));
  }

  return Response.json({ items, errors });
}
