import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);

export const ETF_SCRIPT = path.join(process.cwd(), "etf_ma_ratio.py");

/** 执行 etf_ma_ratio.py，解析它 stdout 的 JSON。 */
export async function runEtfScript(code: string): Promise<any> {
  const bins = [process.env.PYTHON, "python", "py", "python3"].filter(Boolean) as string[];
  let lastErr: unknown;

  for (const bin of bins) {
    try {
      const { stdout } = await run(bin, [ETF_SCRIPT, code], {
        timeout: 60_000,
        windowsHide: true,
        maxBuffer: 1 << 20,
      });
      return JSON.parse(stdout.trim().split("\n").pop() ?? "");
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr ?? new Error("找不到可用的 python");
}
