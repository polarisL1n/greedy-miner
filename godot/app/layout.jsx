import './globals.css'

const title = '贪婪矿工 · Godot Web'
const description = '戴上矿灯，深入四层矿洞寻找矿石和遗珍。留足氧气回到木梯，再把收获换成下一趟的装备。'
export const metadata = {
  title,
  description,
  openGraph: { title, description, type: 'website', locale: 'zh_CN' },
}
export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#160f1e',
}
export default function RootLayout({ children }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  )
}
