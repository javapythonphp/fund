"use client";

import { useEffect, useMemo } from "react";
import {
  Alert,
  Flex,
  Statistic,
  Table,
  Tag,
  Typography,
  type TableProps,
} from "antd";
import { useEtfSearch, type Etf } from "./hooks/useEtfSearch";

const { Title, Text } = Typography;

const UP = "#ff5c5c";
const DOWN = "#2ecc71";

const SRC_COLOR: Record<string, string> = { em: "geekblue", sina: "gold" };

const pctOf = (it: Etf) => (it.ratio - 1) * 100;
const colorOf = (n: number) => (n >= 0 ? UP : DOWN);
const fmt = (v: number) => v.toFixed(3);

export default function ComparePage() {
  const { items, loading, error, loadAll } = useEtfSearch();

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const stats = useMemo(() => {
    const above = items.filter((i) => i.ratio >= 1).length;
    const avg = items.length ? items.reduce((s, i) => s + i.ratio, 0) / items.length : 0;
    return { total: items.length, above, below: items.length - above, avg };
  }, [items]);

  const columns: TableProps<Etf>["columns"] = [
    {
      title: "名称",
      dataIndex: "name",
      ellipsis: true,
      render: (v: string) => <Text>{v || "—"}</Text>,
    },
    {
      title: "代码",
      dataIndex: "code",
      render: (v: string) => (
        <Text strong style={{ fontVariantNumeric: "tabular-nums", letterSpacing: 0.5 }}>
          {v}
        </Text>
      ),
    },
    {
      title: "来源",
      dataIndex: "src",
      width: 100,
      render: (v: string) => <Tag color={SRC_COLOR[v]}>{v}</Tag>,
    },
    {
      title: "现价",
      dataIndex: "price",
      align: "right",
      render: fmt,
    },
    {
      title: "MA250",
      dataIndex: "ma250",
      align: "right",
      render: fmt,
    },
    {
      title: "比价",
      dataIndex: "ratio",
      align: "right",
      sorter: (a, b) => a.ratio - b.ratio,
      defaultSortOrder: "descend",
      render: (v: number) => (
        <Text strong style={{ color: colorOf(v - 1), fontVariantNumeric: "tabular-nums" }}>
          {fmt(v)}
        </Text>
      ),
    },
    {
      title: "较均线",
      key: "pct",
      align: "right",
      sorter: (a, b) => a.ratio - b.ratio,
      render: (_: unknown, it: Etf) => {
        const pct = pctOf(it);
        return (
          <Text style={{ color: colorOf(pct), fontVariantNumeric: "tabular-nums" }}>
            {pct >= 0 ? "▲" : "▼"} {pct >= 0 ? "+" : ""}
            {pct.toFixed(2)}%
          </Text>
        );
      },
    },
    {
      title: "5年分位",
      dataIndex: "percentile",
      align: "right",
      sorter: (a, b) => (a.percentile ?? -1) - (b.percentile ?? -1),
      render: (v: number | null) =>
        v == null ? (
          <Text type="secondary">—</Text>
        ) : (
          <Text style={{ color: v >= 50 ? UP : DOWN, fontVariantNumeric: "tabular-nums" }}>
            {v.toFixed(1)}%
          </Text>
        ),
    },
  ];

  return (
    <>
      <Title level={2} style={{ marginTop: 0, marginBottom: 4 }}>
        ETF 均线比价
      </Title>
      <Text type="secondary">现价 / 250 日前复权均线</Text>

      <Flex
        wrap
        gap={40}
        style={{
          marginTop: 28,
          padding: "20px 28px",
          background: "#1d1d1f",
          borderRadius: 14,
          border: "1px solid #2a2a2e",
        }}
      >
        <Statistic title="标的数" value={stats.total} />
        <Statistic title="高于均线" value={stats.above} valueStyle={{ color: UP }} suffix={`/ ${stats.total}`} />
        <Statistic title="低于均线" value={stats.below} valueStyle={{ color: DOWN }} suffix={`/ ${stats.total}`} />
        <Statistic
          title="平均比价"
          value={stats.avg}
          precision={3}
          valueStyle={{ color: colorOf(stats.avg - 1) }}
        />
      </Flex>

      {error && <Alert style={{ marginTop: 16 }} type="error" message={error} showIcon />}

      <Table<Etf>
        style={{ marginTop: 20 }}
        rowKey="code"
        size="middle"
        columns={columns}
        dataSource={items}
        loading={loading}
        pagination={false}
        scroll={{ x: 900 }}
        locale={{ emptyText: "暂无数据" }}
      />
    </>
  );
}
