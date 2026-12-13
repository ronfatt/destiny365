import "@fontsource/cinzel/latin-500.css";
import "@fontsource/noto-serif-sc/500.css";
import "./style.css";
export const metadata = {
  metadataBase: new URL(process.env.SITE_URL || "http://localhost:3000"),
  title: "DESTINY 365 | 命运365",
  description: "每一天，遇见不同的自己。探索十二生肖守护者与五大命理视角。",
  openGraph: { title: "DESTINY 365 · 命运365", images: ["/hero.webp"] },
  manifest: "/manifest.webmanifest",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
