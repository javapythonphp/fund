import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const run = promisify(execFile);
const SCRIPT = path.join(process.cwd(), "etf_ratio_history.py");

async function runHistoryScript(code: string): Promise<any> {
  const bins = [process.env.PYTHON, "python", "py", "python3"].filter(Boolean) as string[];
  let lastErr: unknown;

  for (const bin of bins) {
    try {
      const { stdout } = await run(bin, [SCRIPT, code], {
        timeout: 60_000,
        windowsHide: true,
        maxBuffer: 16 << 20,
        encoding: "utf8",
      });
      return JSON.parse(stdout.trim().split("\n").pop() ?? "");
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr ?? new Error("找不到可用的 python");
}

export async function GET(req: Request) {
  const code = new URL(req.url).searchParams.get("code")?.trim() ?? "";
  if (!/^\d{6}$/.test(code)) {
    return Response.json({ error: "无效的 ETF 代码" }, { status: 400 });
  }
  try {
    const data = await runHistoryScript(code);
    if (data.error) throw new Error(data.error);
    return Response.json(data);
  } catch (err) {
    return Response.json({ error: (err as Error).message }, { status: 500 });
  }
}
