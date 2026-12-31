import { apiOrigin } from '@/api-origin'
// The optimizer makes an internal subrequest that may skip the public proxy.
export async function GET(request, { params }) {
  const { file } = await params
  if (
    file.length > 2 ||
    (file.length === 2 && file[0] !== 'resized') ||
    !/^[^\\/]+\.(png|jpe?g|webp|avif)$/i.test(file.at(-1))
  )
    return new Response(null, { status: 404 })
  const response = await fetch(
    apiOrigin + '/uploads/re-image/' + file.map(encodeURIComponent).join('/'),
    { cache: 'no-store', redirect: 'error' },
  )
  const type = response.headers.get('content-type') || ''
  if (!response.ok || !type.startsWith('image/')) return new Response(null, { status: 404 })
  return new Response(response.body, { headers: { 'Content-Type': type } })
}
