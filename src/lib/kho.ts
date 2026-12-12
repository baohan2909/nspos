// Trạng thái dùng chung của app: phiên đăng nhập, danh mục, giỏ hàng, đơn chờ gửi
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { goi, LoiApi } from './api';
import { CAU_HINH_MAC_DINH, CauHinhKM, DonViRa, DonViVao, KetQuaKM, tinhKhuyenMai } from './khuyen-mai';
import { boDau, tachMa, taoId, taoMaDon } from './dinh-dang';

export interface SanPham {
  b: string;            // mã vạch
  m: string;            // mã hàng (DÒNG-MÀU-CỠ)
  t: string;            // tên
  h: string | null;     // ảnh
  g: number;            // giá niêm yết
  gs: number | null;    // giá đang giảm riêng (hàng sale)
  n: string;            // BH | NV | PK
  n3: string | null;
  k: number;            // tồn tại cửa hàng
  _tim?: string;        // chuỗi tìm kiếm đã bỏ dấu
}
export interface Nguoi { ma: string; ten: string; vai_tro: string; ma_ch: string | null; duyet_ck: boolean; quan_tri: boolean }
export interface CuaHang { ma_ch: string; ten: string; khu_vuc: string | null }
export interface CauHinh {
  chuong_trinh: CauHinhKM;
  thanh_toan: string[];
  chiet_khau: { het_han_phut: number; ly_do: string[] };
  doi_hang: { han_ngay: number | null };
  phien_ban: { toi_thieu: string };
}
const CAU_HINH_GOC: CauHinh = {
  chuong_trinh: CAU_HINH_MAC_DINH, thanh_toan: ['TIEN_MAT', 'CHUYEN_KHOAN', 'THE'],
  chiet_khau: { het_han_phut: 10, ly_do: ['Lý do khác'] }, doi_hang: { han_ngay: null }, phien_ban: { toi_thieu: '0.1.0' },
};

const doc = async <T,>(k: string): Promise<T | null> => { try { const s = await AsyncStorage.getItem(k); return s ? JSON.parse(s) as T : null; } catch { return null; } };
const ghi = (k: string, v: unknown) => { AsyncStorage.setItem(k, JSON.stringify(v)).catch(() => {}); };
const xoa = (k: string) => { AsyncStorage.removeItem(k).catch(() => {}); };

// ───────── Thông báo nổi ─────────
interface KhoBao { tin: { id: number; chu: string; loai: 'tot' | 'loi' | 'thuong' } | null; bao: (chu: string, loai?: 'tot' | 'loi' | 'thuong') => void; tat: () => void }
let demBao = 0;
export const useBao = create<KhoBao>((set, get) => ({
  tin: null,
  bao: (chu, loai = 'thuong') => {
    const id = ++demBao; set({ tin: { id, chu, loai } });
    setTimeout(() => { if (get().tin?.id === id) set({ tin: null }); }, loai === 'loi' ? 4200 : 2400);
  },
  tat: () => set({ tin: null }),
}));
export const bao = (chu: string, loai?: 'tot' | 'loi' | 'thuong') => useBao.getState().bao(chu, loai);
export const baoLoi = (e: unknown) => bao(e instanceof Error ? e.message : 'Có lỗi xảy ra', 'loi');

// ───────── Phiên đăng nhập ─────────
interface KhoPhien {
  sanSang: boolean; token: string | null; nguoi: Nguoi | null; cauHinh: CauHinh; cuaHang: CuaHang[]; maCh: string | null;
  khoiPhuc: () => Promise<void>;
  dangNhap: (ma: string, mk: string) => Promise<void>;
  napKhoiDong: () => Promise<void>;
  chonCh: (ma: string) => void;
  dangXuat: () => void;
  tenCh: () => string;
}
export const usePhien = create<KhoPhien>((set, get) => ({
  sanSang: false, token: null, nguoi: null, cauHinh: CAU_HINH_GOC, cuaHang: [], maCh: null,
  khoiPhuc: async () => {
    const luu = await doc<{ token: string; maCh: string | null; nguoi: Nguoi; cauHinh: CauHinh; cuaHang: CuaHang[] }>('pos.phien');
    if (luu?.token) {
      set({ token: luu.token, maCh: luu.maCh, nguoi: luu.nguoi, cauHinh: { ...CAU_HINH_GOC, ...(luu.cauHinh || {}) }, cuaHang: luu.cuaHang || [] });
      await useGio.getState().khoiPhuc();
      await useHangCho.getState().khoiPhuc();
      set({ sanSang: true });
      get().napKhoiDong().catch(() => {});   // làm mới ở nền; mất mạng vẫn dùng bản đã lưu
    } else set({ sanSang: true });
  },
  dangNhap: async (ma, mk) => {
    const r = await goi<any>('fn_dang_nhap', { p_user: ma.trim().toUpperCase(), p_pass: mk }, 'chiahang');
    if (!r?.token) throw new LoiApi('SAI_MK', r?.loi || 'Sai mã đăng nhập hoặc mật khẩu');
    set({ token: r.token });
    await get().napKhoiDong();
  },
  napKhoiDong: async () => {
    const token = get().token; if (!token) return;
    try {
      const r = await goi<any>('pos_khoi_dong', { p_token: token });
      const nguoi: Nguoi = r.nguoi; const cuaHang: CuaHang[] = r.cua_hang || [];
      let maCh = nguoi.vai_tro === 'CH' ? nguoi.ma_ch : (get().maCh || nguoi.ma_ch);
      if (maCh && !cuaHang.some((c) => c.ma_ch === maCh)) maCh = null;
      if (!maCh && cuaHang.length === 1) maCh = cuaHang[0].ma_ch;
      const cauHinh = { ...CAU_HINH_GOC, ...(r.cau_hinh || {}) };
      set({ nguoi, cuaHang, maCh, cauHinh });
      ghi('pos.phien', { token, maCh, nguoi, cauHinh, cuaHang });
    } catch (e) {
      if (e instanceof LoiApi && e.ma === 'PHIEN_HET_HAN') { get().dangXuat(); bao('Phiên đăng nhập đã hết hạn', 'loi'); }
      throw e;
    }
  },
  chonCh: (ma) => {
    if (ma === get().maCh) return;
    set({ maCh: ma });
    const s = get(); ghi('pos.phien', { token: s.token, maCh: ma, nguoi: s.nguoi, cauHinh: s.cauHinh, cuaHang: s.cuaHang });
    useGio.getState().lamTrong();
    useDanhMuc.setState({ sp: [], theoMa: new Map(), taiLuc: null, tonLuc: null, maCh: null });
    useDanhMuc.getState().tai(true).catch(baoLoi);
  },
  dangXuat: () => {
    xoa('pos.phien'); xoa('pos.gio');
    set({ token: null, nguoi: null, maCh: null, cuaHang: [] });
    useGio.setState({ dong: [], khach: { sdt: '', ten: '', thanThiet: false }, ck: null });
    useDanhMuc.setState({ sp: [], theoMa: new Map(), taiLuc: null, tonLuc: null, maCh: null });
  },
  tenCh: () => { const s = get(); return s.cuaHang.find((c) => c.ma_ch === s.maCh)?.ten || s.maCh || ''; },
}));

// Gọi hàm pos_* kèm phiên; phiên hết hạn thì tự đăng xuất
export async function goiPos<T = any>(ham: string, thamSo: Record<string, unknown> = {}): Promise<T> {
  const token = usePhien.getState().token;
  if (!token) throw new LoiApi('PHIEN_HET_HAN', 'Chưa đăng nhập');
  try { return await goi<T>(ham, { p_token: token, ...thamSo }); }
  catch (e) {
    if (e instanceof LoiApi && e.ma === 'PHIEN_HET_HAN') usePhien.getState().dangXuat();
    throw e;
  }
}

// ───────── Danh mục + tồn của cửa hàng ─────────
interface KhoDanhMuc {
  maCh: string | null; sp: SanPham[]; theoMa: Map<string, SanPham>; taiLuc: string | null; tonLuc: string | null; dangTai: boolean;
  tai: (buoc?: boolean) => Promise<void>;
  them: (s: SanPham) => void;
  doiTon: (b: string, lech: number) => void;
}
const ganTim = (s: SanPham): SanPham => ({ ...s, _tim: boDau(`${s.m} ${s.t} ${s.b}`) });
export const useDanhMuc = create<KhoDanhMuc>((set, get) => ({
  maCh: null, sp: [], theoMa: new Map(), taiLuc: null, tonLuc: null, dangTai: false,
  tai: async (buoc = false) => {
    const maCh = usePhien.getState().maCh; if (!maCh) return;
    if (get().dangTai) return;
    if (get().maCh !== maCh || get().sp.length === 0) {
      const luu = await doc<{ sp: SanPham[]; taiLuc: string; tonLuc: string | null }>(`pos.dm.${maCh}`);
      if (luu?.sp?.length) set({ maCh, sp: luu.sp, theoMa: new Map(luu.sp.map((x) => [x.b, x])), taiLuc: luu.taiLuc, tonLuc: luu.tonLuc });
    }
    const cu = get().taiLuc ? Date.now() - new Date(get().taiLuc as string).getTime() : Infinity;
    if (!buoc && get().maCh === maCh && cu < 3 * 60 * 1000) return;   // mới tải dưới 3 phút thì thôi
    set({ dangTai: true });
    try {
      const r = await goiPos<any>('pos_danh_muc', { p_ma_ch: maCh });
      const sp: SanPham[] = (r.sp || []).map(ganTim);
      set({ maCh, sp, theoMa: new Map(sp.map((x) => [x.b, x])), taiLuc: r.luc, tonLuc: r.ton_luc });
      ghi(`pos.dm.${maCh}`, { sp, taiLuc: r.luc, tonLuc: r.ton_luc });
    } finally { set({ dangTai: false }); }
  },
  them: (s) => { if (get().theoMa.has(s.b)) return; const x = ganTim(s); const sp = [...get().sp, x]; set({ sp, theoMa: new Map(sp.map((y) => [y.b, y])) }); },
  doiTon: (b, lech) => {
    const sp = get().sp.map((x) => (x.b === b ? { ...x, k: x.k + lech } : x));
    set({ sp, theoMa: new Map(sp.map((y) => [y.b, y])) });
  },
}));

// ───────── Giỏ hàng ─────────
export interface DongGio { b: string; sl: number }
export interface ChietKhau { id: string; trangThai: string; soTien: number; soTienDuyet: number | null; hetHan: string | null; lyDoTuChoi: string | null; tenDuyet: string | null; dauGio: string }
interface KhoGio {
  dong: DongGio[]; khach: { sdt: string; ten: string; thanThiet: boolean }; ck: ChietKhau | null;
  khoiPhuc: () => Promise<void>;
  them: (b: string, sl?: number) => void;
  datSl: (b: string, sl: number) => void;
  datKhach: (k: Partial<KhoGio['khach']>) => void;
  datCk: (ck: ChietKhau | null) => void;
  lamTrong: () => void;
}
const luuGio = (s: KhoGio) => ghi('pos.gio', { dong: s.dong, khach: s.khach, ck: s.ck });
export const useGio = create<KhoGio>((set, get) => ({
  dong: [], khach: { sdt: '', ten: '', thanThiet: false }, ck: null,
  khoiPhuc: async () => { const l = await doc<any>('pos.gio'); if (l?.dong) set({ dong: l.dong, khach: l.khach || { sdt: '', ten: '', thanThiet: false }, ck: l.ck || null }); },
  them: (b, sl = 1) => {
    const co = get().dong.find((d) => d.b === b);
    const dong = co ? get().dong.map((d) => (d.b === b ? { ...d, sl: d.sl + sl } : d)) : [...get().dong, { b, sl }];
    set({ dong }); luuGio(get());
  },
  datSl: (b, sl) => { const dong = sl <= 0 ? get().dong.filter((d) => d.b !== b) : get().dong.map((d) => (d.b === b ? { ...d, sl } : d)); set({ dong }); luuGio(get()); },
  datKhach: (k) => { set({ khach: { ...get().khach, ...k } }); luuGio(get()); },
  datCk: (ck) => { set({ ck }); luuGio(get()); },
  lamTrong: () => { set({ dong: [], khach: { sdt: '', ten: '', thanThiet: false }, ck: null }); xoa('pos.gio'); },
}));

export interface DonViGio extends DonViRa { sp: SanPham }
export interface KetQuaGio { kq: KetQuaKM; donVi: DonViGio[]; soSp: number; dauGio: string }
// Tính giỏ: bung từng đơn vị, chạy bộ máy khuyến mãi
export function tinhGio(dong: DongGio[], theoMa: Map<string, SanPham>, cauHinh: CauHinhKM, thanThiet: boolean): KetQuaGio {
  const vao: DonViVao[] = []; const sps: SanPham[] = [];
  for (const d of dong) {
    const sp = theoMa.get(d.b); if (!sp) continue;
    for (let i = 0; i < d.sl; i++) {
      vao.push({ khoa: `${d.b}#${i}`, gia: sp.gs ?? sp.g, laSale: sp.gs != null, nganh: sp.n });
      sps.push(sp);
    }
  }
  const kq = tinhKhuyenMai(vao, cauHinh, thanThiet);
  const donVi = kq.donVi.map((x, i) => ({ ...x, sp: sps[i] }));
  const dauGio = donVi.map((x) => `${x.sp.b}:${x.gia}`).sort().join('|') + '#' + kq.tongTra;
  return { kq, donVi, soSp: vao.length, dauGio };
}
export const dongGuiDi = (donVi: DonViGio[]) => donVi.map((x) => ({ barcode: x.sp.b, gia_niem_yet: x.gia, gia_tra: x.tra, vai: x.vai, nhom: x.nhom ?? null }));

// ───────── Đơn chờ gửi (mất mạng lúc thanh toán) ─────────
export interface ViecCho { khoa: string; ham: 'pos_tao_don' | 'pos_doi_hang'; thamSo: Record<string, unknown>; maDon: string; tongTra: number; luc: string; loi?: string }
interface KhoHangCho { viec: ViecCho[]; dangGui: boolean; khoiPhuc: () => Promise<void>; them: (v: ViecCho) => void; guiHet: () => Promise<number> }
export const useHangCho = create<KhoHangCho>((set, get) => ({
  viec: [], dangGui: false,
  khoiPhuc: async () => { const l = await doc<ViecCho[]>('pos.cho'); if (l?.length) set({ viec: l }); },
  them: (v) => { const viec = [...get().viec, v]; set({ viec }); ghi('pos.cho', viec); },
  guiHet: async () => {
    if (get().dangGui || get().viec.length === 0) return 0;
    set({ dangGui: true }); let xong = 0;
    try {
      for (const v of [...get().viec]) {
        try {
          await goiPos(v.ham, v.thamSo);
          xong++;
          const viec = get().viec.filter((x) => x.khoa !== v.khoa); set({ viec }); ghi('pos.cho', viec);
        } catch (e) {
          if (e instanceof LoiApi && e.ma === 'MAT_MANG') break;          // vẫn mất mạng: để lần sau
          if (e instanceof LoiApi && e.ma === 'PHIEN_HET_HAN') break;
          const viec = get().viec.map((x) => (x.khoa === v.khoa ? { ...x, loi: e instanceof Error ? e.message : 'Lỗi' } : x));
          set({ viec }); ghi('pos.cho', viec);
        }
      }
    } finally { set({ dangGui: false }); }
    return xong;
  },
}));

export { taoId, taoMaDon, tachMa };
