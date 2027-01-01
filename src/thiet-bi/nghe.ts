// Nhận giọng nói trên bản cài iPhone/Android: dùng nút micro có sẵn trên bàn phím của máy (đọc chính tả của hệ điều hành).
export interface TaiNghe { khiChu: (chu: string, xong: boolean) => void; khiLoi: (m: string, chan: boolean) => void; khiTat: () => void }
export const coNghe = () => false;
export function ngheLien(tai: TaiNghe): () => void { tai.khiLoi('Chạm biểu tượng micro trên bàn phím để nói.', true); return () => {}; }
