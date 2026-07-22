// 后端 API 封装：非 2xx 统一抛 detail 中文错误；网络级失败也走中文兜底
async function request(path, options) {
  let resp
  try {
    resp = await fetch(path, options)
  } catch {
    throw new Error('博物馆暂时闭馆，请稍后再试。')
  }
  let body = null
  try {
    body = await resp.json()
  } catch {
    // 非 JSON 响应
  }
  if (!resp.ok) throw new Error((body && body.detail) || '博物馆暂时闭馆，请稍后再试。')
  return body
}

export const postWander = (anonId, transcript) =>
  request('/api/wander', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ anon_id: anonId, transcript }),
  })

export const getExhibits = (anonId) =>
  request(`/api/exhibits?anon_id=${encodeURIComponent(anonId)}`)

export const getExhibit = (id, anonId) =>
  request(`/api/exhibit/${id}?anon_id=${encodeURIComponent(anonId)}`)

export const getGallery = () => request('/api/gallery')
