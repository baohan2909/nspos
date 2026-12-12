import { MAY_CHU, KHOA_CONG_KHAI } from './cau-hinh';

export class LoiApi extends Error {
  ma: string;
  constructor(ma: string, noiDung: string) { super(noiDung); this.ma = ma; }
}

// Gọi một hàm trên máy chủ. Lỗi do máy chủ báo có dạng "MA_LOI: nội dung tiếng Việt".
export async function goi<T = any>(ham: string, thamSo: Record<string, unknown>, luocDo?: string, choToiDa = 20000): Promise<T> {
  const dk = new AbortController();
  const hen = setTimeout(() => dk.abort(), choToiDa);
  let r: Response;
  try {
    r = await fetch(`${MAY_CHU}/rest/v1/rpc/${ham}`, {
      method: 'POST',
      headers: {
        apikey: KHOA_CONG_KHAI, Authorization: `Bearer ${KHOA_CONG_KHAI}`, 'Content-Type': 'application/json',
        ...(luocDo ? { 'Content-Profile': luocDo, 'Accept-Profile': luocDo } : {}),
      },
      body: JSON.stringify(thamSo), signal: dk.signal,
    });
  } catch {
    throw new LoiApi('MAT_MANG', 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.');
  } finally { clearTimeout(hen); }
  const chu = await r.text();
  let j: any = null;
  try { j = chu ? JSON.parse(chu) : null; } catch { /* không phải JSON */ }
  if (!r.ok) {
    const nd: string = (j && (j.message || j.msg)) || `Máy chủ báo lỗi ${r.status}`;
    const m = /^([A-Z_]+): ([\s\S]*)$/.exec(nd);
    if (m) throw new LoiApi(m[1], m[2]);
    if (/57014|statement timeout/i.test(nd)) throw new LoiApi('QUA_GIO', 'Máy chủ đang bận, thử lại sau ít giây.');
    throw new LoiApi('LOI', nd);
  }
  return j as T;
}
