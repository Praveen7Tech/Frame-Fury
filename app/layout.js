import './theme.css'
export const metadata = { icons:{icon:'/assets/imgs/theme/frame_fury_logo.png'}, title: 'FrameFury | Automotive wall art', description: 'Explore framed supercar and hypercar photography at FrameFury.' }
export default function Layout({children}) {
  return <html lang="en"><body>{children}</body></html>
}
