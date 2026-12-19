"use client";

import { type ReactNode } from "react";
import { ConfigProvider, Layout, Menu, Typography, theme } from "antd";
import { DashboardOutlined, LineChartOutlined } from "@ant-design/icons";
import Link from "next/link";
import { usePathname } from "next/navigation";

const { Sider, Content } = Layout;
const { Text } = Typography;

const NAV_ITEMS = [
  { key: "/compare", icon: <DashboardOutlined />, label: <Link href="/compare">比价看板</Link> },
  { key: "/ratio", icon: <LineChartOutlined />, label: <Link href="/ratio">比价曲线</Link> },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <ConfigProvider theme={{ algorithm: theme.darkAlgorithm }}>
      <Layout style={{ minHeight: "100vh", background: "transparent" }}>
        <Sider
          width={220}
          breakpoint="lg"
          collapsedWidth={64}
          style={{
            position: "sticky",
            top: 0,
            height: "100vh",
            background: "#141417",
            borderRight: "1px solid #26262b",
          }}
        >
          <div
            style={{
              padding: "22px 20px 14px",
              fontSize: 16,
              fontWeight: 700,
              letterSpacing: 1,
              whiteSpace: "nowrap",
              overflow: "hidden",
            }}
          >
            ETF 看板
          </div>
          <Menu
            mode="inline"
            theme="dark"
            selectedKeys={[pathname]}
            items={NAV_ITEMS}
            style={{ background: "transparent", borderInlineEnd: "none" }}
          />
          <div style={{ position: "absolute", bottom: 16, left: 0, right: 0, padding: "0 20px" }}>
            <Text type="secondary" style={{ fontSize: 12 }}>
              数据来源：东财 / 新浪
            </Text>
          </div>
        </Sider>
        <Layout style={{ background: "transparent" }}>
          <Content style={{ padding: "40px 32px 64px", minWidth: 0 }}>
            <div style={{ maxWidth: 1040, margin: "0 auto" }}>{children}</div>
          </Content>
        </Layout>
      </Layout>
    </ConfigProvider>
  );
}
