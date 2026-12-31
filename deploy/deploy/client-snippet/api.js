// Dùng trong Phaser (src/api.js). Với bản Capacitor, đặt BASE = 'https://<ten-app>.onrender.com'
const BASE = import.meta.env.VITE_API_BASE ?? '';
let token = localStorage.getItem('token');

async function call(method, url, body) {
  const res = await fetch(BASE + url, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
  return json;
}

export async function login(username, password, register = false) {
  const r = await call('POST', `/api/auth/${register ? 'register' : 'login'}`, { username, password });
  token = r.token; localStorage.setItem('token', token);
  return r;
}

// Gọi tại các điểm lưu tự động (xem mục 5 của kịch bản)
export const saveGame = (chapter, checkpoint, data, route = null) =>
  call('PUT', '/api/save', { chapter, checkpoint, route, data, gameVersion: '0.1.0' });

export const loadGame = async () => (await call('GET', '/api/save')).save;
