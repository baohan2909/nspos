// Nhận giọng nói trên iPhone/Android: bản này dùng nút micro có sẵn trên bàn phím của máy (đọc chính tả của hệ điều hành).
export const coNghe = () => false;
export function batDauNghe(_khiCoChu: (chu: string, xong: boolean) => void, khiLoi: (m: string) => void): () => void {
  khiLoi('Chạm biểu tượng micro trên bàn phím để nói.');
  return () => {};
}
