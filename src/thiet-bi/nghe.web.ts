// Nhận giọng nói trên bản web: bộ nhận dạng tiếng Việt của trình duyệt. Nghe LIỀN MẠCH tới khi người bán tắt.
export interface TaiNghe { khiChu: (chu: string, xong: boolean) => void; khiLoi: (m: string, chan: boolean) => void; khiTat: () => void }
const layLop = () => (typeof window === 'undefined' ? null : (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition || null);
export const coNghe = () => !!layLop();
const ghep = (a: string, b: string) => `${a} ${b}`.replace(/\s+/g, ' ').trim();
const IM_TOI_DA = 30000;   // im 30 giây thì tự tắt micro

// Mỗi lần gọi là một lượt nói. khiChu luôn nhận TOÀN BỘ câu của lượt này (trình duyệt hay sửa lại chữ cũ nên không cắt nhỏ).
export function ngheLien(tai: TaiNghe): () => void {
  const Lop = layLop();
  if (!Lop) { tai.khiLoi('Trình duyệt này chưa hỗ trợ nhận giọng nói. Hãy dùng micro trên bàn phím.', true); return () => {}; }
  // Android chỉ nghe ổn từng câu ngắn nên nối các câu lại; iPhone và máy tính để nguyên một phiên dài, tránh tắt bật (iOS 27 hay bị điếc sau khi bật lại)
  const android = /Android/i.test(navigator.userAgent);
  let tat = false; let may: any = null; let truoc = ''; let nay = ''; let luc = Date.now(); let loiLien = 0; let moLuc = 0; let hen: any = null;
  const ket = () => { if (tat) return; tat = true; clearTimeout(hen); document.removeEventListener('visibilitychange', an); tai.khiTat(); };
  const mo = () => {
    if (tat) return;
    may = new Lop(); may.lang = 'vi-VN'; may.interimResults = true; may.continuous = !android; may.maxAlternatives = 1; nay = ''; moLuc = Date.now(); let loi = '';
    may.onresult = (e: any) => {
      if (tat) return; let c = ''; let xong = true;
      for (let i = 0; i < e.results.length; i++) { c = ghep(c, e.results[i][0].transcript); if (!e.results[i].isFinal) xong = false; }
      nay = c; luc = Date.now(); loiLien = 0; tai.khiChu(ghep(truoc, nay), xong);
    };
    may.onerror = (e: any) => {
      loi = e?.error || '';
      if (loi === 'not-allowed' || loi === 'service-not-allowed') { tai.khiLoi('Chưa cấp quyền micro. Bật micro cho trang này, hoặc dùng micro trên bàn phím.', true); ket(); }
      else if (loi === 'audio-capture') { tai.khiLoi('Không thấy micro trên máy này.', true); ket(); }
      else if (loi === 'network') loiLien++;
    };
    may.onend = () => {
      truoc = ghep(truoc, nay); nay = ''; if (tat) return;
      if (Date.now() - moLuc < 500) loiLien++;
      if (loiLien >= 4) { tai.khiLoi(loi === 'network' ? 'Mất mạng nên chưa nghe được.' : 'Micro chưa nghe được, hãy dùng micro trên bàn phím.', true); ket(); return; }
      if (Date.now() - luc > IM_TOI_DA) { ket(); return; }
      hen = setTimeout(mo, loiLien ? 400 : 60);
    };
    try { may.start(); } catch { loiLien++; if (loiLien < 4) hen = setTimeout(mo, 400); else { tai.khiLoi('Không bật được micro.', true); ket(); } }
  };
  const dung = () => { const m = may; ket(); try { m?.stop(); } catch { /* đã dừng */ } };
  function an() { if (document.hidden) dung(); }
  document.addEventListener('visibilitychange', an);
  mo(); return dung;
}
