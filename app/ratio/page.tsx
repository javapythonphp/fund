"use client";

import { useEffect, useMemo } from "react";
import { Alert, Empty, Flex, Spin, Statistic, Tag, Typography } from "antd";
import { RatioChart } from "./components/RatioChart";
import {
  useRatioHistory,
  type RatioHistory,
  type RatioPoint,
} from "./hooks/useRatioHistory";

const { Title, Text } = Typography;

const UP = "#ff5c5c";
const DOWN = "#2ecc71";

const colorOf = (n: number) => (n >= 0 ? UP : DOWN);

function fmtSpan(points: RatioPoint[]) {
  if (points.length < 2) return "—";
  const first = points[0].d;
  const last = points[points.length - 1].d;
  const years = (Date.parse(last) - Date.parse(first)) / (365.25 * 86400_000);
  return `${first} ~ ${last}（${years.toFixed(1)} 年）`;
}

function EtfSection({ data }: { data: RatioHistory }) {
  const stats = useMemo(() => {
    const vals = data.points.map((p) => p.r);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const avg = vals.reduce((s, v) => s + v, 0) / vals.length;
    return { min, max, avg };
  }, [data.points]);

  const span = fmtSpan(data.points);
  const shortHistory = data.points.length < 1150;

  return (
    <section
      style={{
        marginTop: 20,
        padding: "20px 22px 12px",
        background: "#1d1d1f",
        borderRadius: 14,
        border: "1px solid #2a2a2e",
      }}
    >
      <Flex align="center" gap={10} wrap>
        <Title level={4} style={{ margin: 0 }}>
          {data.name || "—"}
        </Title>
        <Text strong>{data.code}</Text>
        <Tag color={data.src === "em" ? "geekblue" : "gold"}>{data.src}</Tag>
        {shortHistory && <Tag color="orange">不足5年</Tag>}
        <Text type="secondary" style={{ fontSize: 12 }}>
          {span} · {data.points.length} 个交易日
        </Text>
      </Flex>

      <Flex wrap gap={36} style={{ marginTop: 14 }}>
        <Statistic title="现价" value={data.price} precision={3} />
        <Statistic title="MA250" value={data.ma250} precision={3} />
        <Statistic
          title="当前比价"
          value={data.ratio}
          precision={3}
          valueStyle={{ color: colorOf(data.ratio - 1) }}
        />
        <Statistic
          title="5年分位"
          value={data.percentile ?? undefined}
          precision={1}
          suffix={data.percentile == null ? undefined : "%"}
          valueStyle={{
            color: data.percentile == null ? undefined : colorOf((data.percentile ?? 50) - 50),
          }}
        />
        <Statistic
          title="区间均值"
          value={stats.avg}
          precision={3}
          valueStyle={{ color: colorOf(stats.avg - 1) }}
        />
        <Statistic
          title="区间最高 / 最低"
          value={`${stats.max.toFixed(3)} / ${stats.min.toFixed(3)}`}
        />
      </Flex>

      {data.points.length ? (
        <div style={{ marginTop: 8 }}>
          <RatioChart points={data.points} current={data.ratio} />
        </div>
      ) : (
        <Empty style={{ marginTop: 32 }} description="历史数据不足250天，暂无比价曲线" />
      )}
    </section>
  );
}

export default function RatioPage() {
  const { items, failures, loading, error, loadAll } = useRatioHistory();

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  return (
    <>
      <Title level={2} style={{ marginTop: 0, marginBottom: 4 }}>
        比价曲线
      </Title>
      <Text type="secondary">近5年每个交易日：收盘价 / 250日前复权均线</Text>

      {error && <Alert style={{ marginTop: 16 }} type="error" message={error} showIcon />}
      {failures.length > 0 && (
        <Alert
          style={{ marginTop: 16 }}
          type="warning"
          showIcon
          message={`${failures.length} 个代码查询失败：${failures.map((f) => f.code).join(", ")}`}
        />
      )}

      <Spin spinning={loading}>
        {items.map((it) => (
          <EtfSection key={it.code} data={it} />
        ))}
        {!loading && !error && items.length === 0 && (
          <Empty style={{ marginTop: 48 }} description="暂无可展示的数据" />
        )}
      </Spin>
    </>
  );
}
