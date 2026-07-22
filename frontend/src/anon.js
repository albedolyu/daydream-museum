// 匿名身份：localStorage 持久化，无账号体系
export function getAnonId() {
  let id = localStorage.getItem('anonymous_id')
  if (!id) {
    id = 'anon_' + crypto.randomUUID()
    localStorage.setItem('anonymous_id', id)
  }
  return id
}
