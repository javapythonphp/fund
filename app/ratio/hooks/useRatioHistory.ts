"use client";

import { useCallback, useState } from "react";

export type RatioPoint = { d: string; r: number };

export type RatioHistory = {
  code: string;
  name: string;
  ma250: number;
  price: number;
  ratio: number;
  percentile: number | null;
  src: string;
  points: RatioPoint[];
};

export type RatioFailure = { code: string; error: string };

const CONCURRENCY = 3;

/** 拉取 db.json 里所有 ETF 的近5年比价曲线。 */
export function useRatioHistory() {
  const [items, setItems] = useState<RatioHistory[]>([]);
  const [failures, setFailures] = useState<RatioFailure[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/etfs/codes", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "读取代码失败");
      const codes: string[] = json.codes ?? [];

      const list: RatioHistory[] = [];
      const failed: RatioFailure[] = [];

      for (let i = 0; i < codes.length; i += CONCURRENCY) {
        const chunk = codes.slice(i, i + CONCURRENCY);
        const results = await Promise.all(
          chunk.map(async (code) => {
            try {
              const r = await fetch(`/api/etfs/history?code=${encodeURIComponent(code)}`, {
                cache: "no-store",
              });
              const data = await r.json();
              if (!r.ok) throw new Error(data.error ?? "请求失败");
              return data as RatioHistory;
            } catch (err) {
              failed.push({ code, error: (err as Error).message });
              return null;
            }
          })
        );
        list.push(...results.filter((x): x is RatioHistory => x !== null));
      }

      setItems(list);
      setFailures(failed);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  return { items, failures, loading, error, loadAll };
}
