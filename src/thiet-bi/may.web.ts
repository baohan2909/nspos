// Danh tính của trình duyệt: sinh lần đầu, giữ trong bộ nhớ của trang. Xóa dữ liệu trang thì thành máy mới.
export interface May { id: string; khoa: string; ten: string; nen: string }
let nho: May | null = null;
const hex = (n: number) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => b.toString(16).padStart(2, '0')).join('');
const taoUuid = () => { const h = hex(16); return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`; };
function tenMay() {
  const u = navigator.userAgent;
  const may = /iPhone/.test(u) ? 'iPhone' : /iPad|Macintosh.*Mobile/.test(u) ? 'iPad' : /Android/.test(u) ? ((/Android [^;]+; ([^;)]+)/.exec(u)?.[1] || 'Android').replace(/ Build.*$/, '')) : /Windows/.test(u) ? 'Máy tính Windows' : /Mac OS X/.test(u) ? 'Máy Mac' : 'Máy khác';
  const duyet = /CriOS|Chrome\//.test(u) && !/Edg/.test(u) ? 'Chrome' : /Edg/.test(u) ? 'Edge' : /Firefox|FxiOS/.test(u) ? 'Firefox' : /Safari/.test(u) ? 'Safari' : 'Trình duyệt';
  return `${may} · ${duyet}`;
}
export async function layMay(): Promise<May> {
  if (nho) return nho;
  let id: string | null = null; let khoa: string | null = null;
  try { id = localStorage.getItem('nspos.may.id'); khoa = localStorage.getItem('nspos.may.khoa'); } catch { /* trình duyệt chặn bộ nhớ */ }
  if (!id || !khoa) {
    id = taoUuid(); khoa = hex(32);
    try { localStorage.setItem('nspos.may.id', id); localStorage.setItem('nspos.may.khoa', khoa); } catch { /* dùng tạm trong lần mở này */ }
  }
  nho = { id, khoa, ten: tenMay(), nen: 'web' };
  return nho;
}
