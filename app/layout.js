import './theme.css'
import localFont from 'next/font/local'
const archivo = localFont({
  src: '../node_modules/@fontsource-variable/archivo/files/archivo-latin-wght-normal.woff2',
  weight: '100 900',
  variable: '--font-archivo',
  display: 'swap',
})
export const metadata = {
  icons: { icon: '/assets/imgs/theme/frame_fury_logo.png' },
  title: 'FrameFury | Automotive wall art',
  description: 'Explore framed supercar and hypercar photography at FrameFury.',
}
export default function Layout({ children }) {
  return (
    <html lang="en" className={archivo.variable}>
      <body>{children}</body>
    </html>
  )
}
