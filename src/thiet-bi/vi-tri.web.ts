// Lấy vị trí trên trình duyệt: theo dõi tối đa 6 giây, lấy lần đo chính xác nhất
export interface ViTri { lat: number; lng: number; sai_so: number; gia_lap: boolean; luc: number }
export type MaLoiViTri = 'TU_CHOI' | 'TAT' | 'KHONG_DO_DUOC';
export class LoiViTri extends Error { ma: MaLoiViTri; constructor(ma: MaLoiViTri) { super(ma); this.ma = ma; } }

// moi = true: bỏ vị trí trình duyệt còn nhớ, đo lại từ đầu (nút Kiểm tra lại)
export function layViTri(moi = false): Promise<ViTri> {
  return new Promise((duoc, hong) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) { hong(new LoiViTri('TAT')); return; }
    let tot: ViTri | null = null; let xong = false; let theoDoi = -1; let loi: MaLoiViTri = 'KHONG_DO_DUOC';
    const ket = () => {
      if (xong) return; xong = true; clearTimeout(h1); clearTimeout(h2); if (theoDoi >= 0) navigator.geolocation.clearWatch(theoDoi);
      if (tot) duoc(tot); else hong(new LoiViTri(loi));
    };
    const h1 = setTimeout(() => { if (tot) ket(); }, 6000); const h2 = setTimeout(ket, 15000);
    theoDoi = navigator.geolocation.watchPosition((p) => {
      const v: ViTri = { lat: p.coords.latitude, lng: p.coords.longitude, sai_so: Math.round(p.coords.accuracy), gia_lap: false, luc: Date.now() };
      if (!tot || v.sai_so <= tot.sai_so) tot = v;
      if (v.sai_so <= 60) ket();
    }, (e) => { loi = e.code === 1 ? 'TU_CHOI' : e.code === 2 ? 'TAT' : 'KHONG_DO_DUOC'; if (e.code === 1) ket(); }, { enableHighAccuracy: true, timeout: 14000, maximumAge: moi ? 0 : 10000 });
    if (xong && theoDoi >= 0) navigator.geolocation.clearWatch(theoDoi);
  });
}
