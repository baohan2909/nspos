// Nhận giọng nói trên bản web: bộ nhận dạng tiếng Việt của trình duyệt
export const coNghe = () => typeof window !== 'undefined' && !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
export function batDauNghe(khiCoChu: (chu: string, xong: boolean) => void, khiLoi: (m: string) => void): () => void {
  const Lop = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
  if (!Lop) { khiLoi('Trình duyệt này chưa hỗ trợ nhận giọng nói. Hãy gõ câu lệnh.'); return () => {}; }
  const may = new Lop(); may.lang = 'vi-VN'; may.interimResults = true; may.continuous = false; may.maxAlternatives = 1;
  may.onresult = (e: any) => {
    let chu = ''; let xong = false;
    for (let i = 0; i < e.results.length; i++) { chu += e.results[i][0].transcript; if (e.results[i].isFinal) xong = true; }
    khiCoChu(chu.trim(), xong);
  };
  may.onerror = (e: any) => khiLoi(e?.error === 'not-allowed' ? 'Chưa cấp quyền micro cho trình duyệt.' : 'Không nghe được, hãy thử lại.');
  may.onend = () => khiCoChu('', true);
  try { may.start(); } catch { khiLoi('Không bật được micro.'); }
  return () => { try { may.stop(); } catch { /* đã dừng */ } };
}
