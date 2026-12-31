export async function request(path, data = {}, method = 'POST') {
  const { token } = await (await fetch('/api/csrf', { cache: 'no-store' })).json()
  const multipart = data instanceof FormData
  const response = await fetch('/api' + path, {
    method,
    headers: {
      Accept: 'application/json',
      'X-CSRF-Token': token,
      ...(!multipart && { 'Content-Type': 'application/json' }),
    },
    body: multipart ? data : JSON.stringify(data),
  })
  if (response.redirected) {
    location.assign(response.url)
    return new Promise(() => {})
  }
  const result = response.headers.get('content-type')?.includes('application/json')
    ? await response.json()
    : await response.text()
  if (response.status === 401) location.assign('/login')
  if (!response.ok || (result?.success === false && !result.orderId))
    throw Error(
      result.message || result.error || (typeof result === 'string' ? result : 'Please try again'),
    )
  return result
}
