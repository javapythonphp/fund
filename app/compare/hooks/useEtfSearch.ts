"use client";

import { useCallback, useState } from "react";

export type Etf = {
  code: string;
  name: string;
  ma250: number;
  price: number;
  ratio: number;
  percentile: number | null;
  src: string;
};

/** 调用 /api/etfs/metrics（后端执行 python 脚本），维护结果列表与请求状态。 */
export function useEtfSearch() {
  const [items, setItems] = useState<Etf[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** 进页时批量拉 db.json 里的代码。 */
  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/etfs/metrics", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "请求失败");
      setItems(data.items ?? []);
      if (data.errors?.length) {
        setError(`${data.errors.length} 个代码查询失败：${data.errors.map((e: any) => e.code).join(", ")}`);
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  return { items, loading, error, loadAll };
}
