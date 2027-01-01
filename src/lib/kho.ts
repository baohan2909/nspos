// Trạng thái dùng chung của app: phiên đăng nhập, danh mục, giỏ hàng, đơn chờ gửi
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { goi, LoiApi } from './api';
import { CAU_HINH_MAC_DINH, CauHinhKM, DonViRa, DonViVao, KetQuaKM, tinhKhuyenMai } from './khuyen-mai';
import { boDau, tachMa, taoBienLai, taoId } from './dinh-dang';
import type { DanhXung } from './giong-noi';
import { PHIEN_BAN } from './cau-hinh';
import { layMay } from '../thiet-bi/may';
import { layViTri, LoiViTri, ViTri } from '../thiet-bi/vi-tri';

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
export interface Nguoi { ma: string; ten: string; vai_tro: string; ma_ch: string | null; loai: 'TK' | 'NV'; duyet_ck: boolean; quan_tri: boolean }
export interface NguoiBan { ma: string; ten: string }
export interface CuaHang { ma_ch: string; ten: string; khu_vuc: string | null }
export interface CauHinh {
  chuong_trinh: CauHinhKM;
  thanh_toan: string[];
  chiet_khau: { het_han_phut: number; ly_do: string[] };
  doi_hang: { han_ngay: number | null };
  phien_ban: { toi_thieu: string };
  bao_mat: { bat: boolean; ban_kinh: number; hieu_luc_phut: number; nghi_phut: number; thiet_bi_ch: number; thiet_bi_nv: number };
}
const CAU_HINH_GOC: CauHinh = {
  chuong_trinh: CAU_HINH_MAC_DINH, thanh_toan: ['TIEN_MAT', 'CHUYEN_KHOAN', 'THE'],
  chiet_khau: { het_han_phut: 10, ly_do: ['Lý do khác'] }, doi_hang: { han_ngay: null }, phien_ban: { toi_thieu: '0.1.0' },
  bao_mat: { bat: true, ban_kinh: 200, hieu_luc_phut: 5, nghi_phut: 0, thiet_bi_ch: 1, thiet_bi_nv: 1 },
};
const soBan = (v: string) => v.split('.').reduce((t, x) => t * 1000 + (parseInt(x, 10) || 0), 0);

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
  sanSang: boolean; token: string | null; nguoi: Nguoi | null; nguoiBan: NguoiBan | null; cauHinh: CauHinh; cuaHang: CuaHang[]; maCh: string | null; banCu: boolean;
  khoiPhuc: () => Promise<void>;
  dangNhap: (ma: string, mk: string) => Promise<void>;
  napKhoiDong: () => Promise<void>;
  vaoBan: (ma: string, pin: string, tao: boolean) => Promise<{ ok: boolean; ma_loi?: string; loi?: string }>;
  raBan: () => void;
  chonCh: (ma: string) => void;
  dangXuat: () => void;
}
// Phiên chỉ dùng trong ngày: qua 0 giờ thì đăng nhập lại (máy chủ cũng tự cắt lúc 0 giờ)
const homNay = () => new Date().toDateString();
let ngayPhien = '';
export const quaNgay = () => !!usePhien.getState().token && !!ngayPhien && ngayPhien !== homNay();
export const maDaDung = () => doc<string>('pos.ma');
const luuPhien = () => { const s = usePhien.getState(); if (s.token) ghi('pos.phien', { ngay: homNay(), token: s.token, maCh: s.maCh, nguoi: s.nguoi, nguoiBan: s.nguoiBan, cauHinh: s.cauHinh, cuaHang: s.cuaHang }); };
const doiDanhMuc = () => useDanhMuc.setState({ sp: [], theoMa: new Map(), taiLuc: null, tonLuc: null, maCh: null });
export const usePhien = create<KhoPhien>((set, get) => ({
  sanSang: false, token: null, nguoi: null, nguoiBan: null, cauHinh: CAU_HINH_GOC, cuaHang: [], maCh: null, banCu: false,
  khoiPhuc: async () => {
    const luu = await doc<{ ngay?: string; token: string; maCh: string | null; nguoi: Nguoi; nguoiBan?: NguoiBan | null; cauHinh: CauHinh; cuaHang: CuaHang[] }>('pos.phien');
    if (luu?.token && luu.nguoi?.loai && luu.ngay === homNay()) {
      ngayPhien = luu.ngay;
      const cham = (await doc<number>('pos.cham')) || 0;
      const phut = luu.cauHinh?.bao_mat?.nghi_phut || 0; const nghi = phut > 0 && Date.now() - cham > phut * 60000;
      const giuNguoi = luu.nguoi.loai === 'NV' || luu.nguoi.quan_tri || !nghi;
      set({ token: luu.token, maCh: luu.maCh, nguoi: luu.nguoi, nguoiBan: giuNguoi ? luu.nguoiBan || null : null, cauHinh: { ...CAU_HINH_GOC, ...(luu.cauHinh || {}) }, cuaHang: luu.cuaHang || [] });
      if (!giuNguoi) goi('pos_nguoi_ban_ra', { p_token: luu.token }).catch(() => {});
      await useGio.getState().khoiPhuc();
      await useHangCho.getState().khoiPhuc();
      await useViTri.getState().khoiPhuc();
      set({ sanSang: true });
      get().napKhoiDong().catch(() => {});   // làm mới ở nền; mất mạng vẫn dùng bản đã lưu
    } else { xoa('pos.phien'); await useHangCho.getState().khoiPhuc(); set({ sanSang: true }); }
  },
  dangNhap: async (ma, mk) => {
    const may = await layMay();
    let vt: ViTri | null = null; let loi: LoiViTri | null = null;
    try { vt = await layViTri(); } catch (e) { loi = e instanceof LoiViTri ? e : null; }
    const r = await goi<any>('pos_dang_nhap', { p_ma: ma.trim().toUpperCase(), p_mk: mk, p_tb: may, p_vt: goiViTri(vt) });
    if (!r?.ok) throw new LoiApi(r?.ma_loi || 'SAI_MK', r?.loi || 'Sai mã đăng nhập hoặc mật khẩu');
    ghi('pos.cham', Date.now()); ngayPhien = homNay(); ghi('pos.ma', ma.trim().toUpperCase());
    useViTri.getState().dat(r.vi_tri, vt, loi);
    set({ token: r.token, nguoiBan: null });
    await get().napKhoiDong();
  },
  napKhoiDong: async () => {
    const token = get().token; if (!token) return;
    try {
      const r = await goi<any>('pos_khoi_dong', { p_token: token });
      if (get().token !== token) return;
      const nguoi: Nguoi = r.nguoi; const cuaHang: CuaHang[] = r.cua_hang || [];
      let maCh = nguoi.vai_tro === 'CH' ? nguoi.ma_ch : (get().maCh || nguoi.ma_ch);
      if (maCh && !cuaHang.some((c) => c.ma_ch === maCh)) maCh = null;
      if (!maCh && cuaHang.length === 1) maCh = cuaHang[0].ma_ch;
      const cauHinh: CauHinh = { ...CAU_HINH_GOC, ...(r.cau_hinh || {}) };
      if (get().maCh && maCh !== get().maCh) doiDanhMuc();
      // máy cửa hàng vừa khóa màn (chưa nhập PIN) thì không tự mở lại bằng dữ liệu máy chủ
      const nguoiBan: NguoiBan | null = nguoi.loai === 'NV' || nguoi.quan_tri ? r.nguoi_ban : (get().nguoiBan && r.nguoi_ban ? r.nguoi_ban : null);
      set({ nguoi, nguoiBan, cuaHang, maCh, cauHinh, banCu: soBan(cauHinh.phien_ban.toi_thieu) > soBan(PHIEN_BAN) });
      if (nguoi.vai_tro !== 'CH' || !cauHinh.bao_mat.bat) useViTri.setState({ tt: 'DUOC' });
      luuPhien();
    } catch (e) {
      if (e instanceof LoiApi && e.ma === 'PHIEN_HET_HAN') { get().dangXuat(); bao(e.message, 'loi'); }
      throw e;
    }
  },
  vaoBan: async (ma, pin, tao) => {
    const r = await goiPos<any>('pos_nguoi_ban_vao', { p_ma_nv: ma, p_pin: pin, p_tao: tao });
    if (r?.ok) { set({ nguoiBan: r.nguoi_ban }); ghi('pos.cham', Date.now()); luuPhien(); }
    return r;
  },
  raBan: () => { const token = get().token; set({ nguoiBan: null }); luuPhien(); if (token) goi('pos_nguoi_ban_ra', { p_token: token }).catch(() => {}); },
  chonCh: (ma) => {
    if (ma === get().maCh) return;
    set({ maCh: ma }); luuPhien();
    useGio.getState().lamTrong(); doiDanhMuc();
    useDanhMuc.getState().tai(true).catch(baoLoi);
  },
  dangXuat: () => {
    const token = get().token; if (token) goi('pos_dang_xuat', { p_token: token }).catch(() => {});
    xoa('pos.phien'); xoa('pos.gio'); xoa('pos.vitri');
    set({ token: null, nguoi: null, nguoiBan: null, maCh: null, cuaHang: [] });
    useGio.setState({ ...GIO_TRONG }); useViTri.setState({ ...VI_TRI_TRONG }); doiDanhMuc();
  },
}));

// ───────── Khóa theo vị trí cửa hàng ─────────
export type TrangThaiVT = 'DUOC' | 'DANG_DO' | 'NGOAI_VUNG' | 'YEU' | 'CAN_VI_TRI' | 'TU_CHOI' | 'TAT' | 'GIA_LAP' | 'CHUA_TOA_DO' | 'CHO_DUYET' | 'MAT_MANG';
interface KhoViTri {
  tt: TrangThaiVT; cachM: number | null; banKinh: number | null; saiSo: number | null; tenCh: string | null; lucDuoc: number; lucDo: number; diem: ViTri | null; dangDo: boolean;
  khoiPhuc: () => Promise<void>;
  dat: (r: any, vt: ViTri | null, loi: LoiViTri | null) => TrangThaiVT;
  do: (moi?: boolean) => Promise<TrangThaiVT>;
}
const VI_TRI_TRONG = { tt: 'DANG_DO' as TrangThaiVT, cachM: null, banKinh: null, saiSo: null, tenCh: null, lucDuoc: 0, lucDo: 0, diem: null, dangDo: false };
const goiViTri = (v: ViTri | null) => (v ? { lat: v.lat, lng: v.lng, sai_so: v.sai_so, gia_lap: v.gia_lap, tuoi: Math.max(0, Math.round((Date.now() - v.luc) / 1000)) } : null);
const met = (a: ViTri, b: ViTri) => {
  const r = Math.PI / 180; const x = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lng - a.lng) * r / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(Math.min(1, x)));
};
const GIO_MAT_MANG = 2 * 3600 * 1000;   // mất mạng: còn bán tiếp được 2 giờ kể từ lần xác nhận vị trí gần nhất
let dangDoVT: Promise<TrangThaiVT> | null = null;
export const useViTri = create<KhoViTri>((set, get) => ({
  ...VI_TRI_TRONG,
  khoiPhuc: async () => { const l = await doc<any>('pos.vitri'); if (l) set({ ...l, tt: Date.now() - l.lucDuoc < 4 * 60000 ? 'DUOC' : 'DANG_DO' }); },
  dat: (r, vt, loi) => {
    let tt: TrangThaiVT = r.tt; const truoc = get();
    if (tt === 'CAN_VI_TRI') tt = loi?.ma === 'TU_CHOI' ? 'TU_CHOI' : loi?.ma === 'TAT' ? 'TAT' : 'YEU';
    const hieuLuc = usePhien.getState().cauHinh.bao_mat.hieu_luc_phut * 60000;
    if (tt === 'YEU' && truoc.tt === 'DUOC' && Date.now() - truoc.lucDuoc < hieuLuc * 0.8) { set({ lucDo: Date.now(), saiSo: r.sai_so }); return 'DUOC'; }   // chập chờn thoáng qua: chưa khóa vội
    set({ tt, cachM: r.cach_m, banKinh: r.ban_kinh, saiSo: r.sai_so, tenCh: r.ten_ch, lucDo: Date.now(), diem: vt || truoc.diem, lucDuoc: tt === 'DUOC' ? Date.now() : truoc.lucDuoc });
    if (tt === 'DUOC') { const s = get(); ghi('pos.vitri', { cachM: s.cachM, banKinh: s.banKinh, saiSo: s.saiSo, tenCh: s.tenCh, lucDuoc: s.lucDuoc, lucDo: s.lucDo, diem: s.diem }); }
    return tt;
  },
  do: (moi = false) => {
    if (dangDoVT) return dangDoVT;
    const chay = async (): Promise<TrangThaiVT> => {
      const token = usePhien.getState().token; if (!token) return get().tt;
      set({ dangDo: true });
      let vt: ViTri | null = null; let loi: LoiViTri | null = null;
      try { vt = await layViTri(moi); } catch (e) { loi = e instanceof LoiViTri ? e : new LoiViTri('KHONG_DO_DUOC'); }
      try {
        const r = await goi<any>('pos_vi_tri', { p_token: token, p_vt: goiViTri(vt) });
        if (usePhien.getState().token !== token) return get().tt;
        const tt = get().dat(r, vt, loi);
        if (tt === 'DUOC' && r.ma_ch && usePhien.getState().nguoi?.loai === 'NV' && r.ma_ch !== usePhien.getState().maCh) {
          await usePhien.getState().napKhoiDong(); bao(`Đang bán tại ${r.ten_ch}`, 'tot');
        }
        return tt;
      } catch (e) {
        if (usePhien.getState().token !== token) return get().tt;
        if (e instanceof LoiApi && e.ma === 'PHIEN_HET_HAN') { usePhien.getState().dangXuat(); bao('Phiên đăng nhập đã kết thúc, hãy đăng nhập lại', 'loi'); return 'CAN_VI_TRI'; }
        // mất mạng: vẫn bán tiếp nếu vừa được xác nhận tại cửa hàng và máy chưa rời chỗ
        const s = get(); const xa = vt && s.diem ? met(vt, s.diem) - vt.sai_so : 0;
        const banTiep = (s.tt === 'DUOC' || s.tt === 'DANG_DO') && Date.now() - s.lucDuoc < GIO_MAT_MANG && xa < 400;
        set({ lucDo: Date.now(), tt: banTiep ? 'DUOC' : xa >= 400 ? 'NGOAI_VUNG' : s.tt === 'NGOAI_VUNG' ? 'NGOAI_VUNG' : 'MAT_MANG', ...(banTiep && vt ? { diem: vt } : {}) });
        return get().tt;
      } finally { set({ dangDo: false }); }
    };
    dangDoVT = chay().finally(() => { dangDoVT = null; });
    return dangDoVT;
  },
}));

// Gọi hàm pos_* kèm phiên. Vị trí hết hiệu lực thì tự đo lại rồi gọi lại một lần; phiên hết hạn thì đăng xuất.
export async function goiPos<T = any>(ham: string, thamSo: Record<string, unknown> = {}, lan = 0): Promise<T> {
  const token = usePhien.getState().token;
  if (!token) throw new LoiApi('PHIEN_HET_HAN', 'Chưa đăng nhập');
  try { return await goi<T>(ham, { p_token: token, ...thamSo }); }
  catch (e) {
    if (e instanceof LoiApi) {
      if (e.ma === 'CAN_VI_TRI' && lan === 0 && (await useViTri.getState().do()) === 'DUOC') return goiPos<T>(ham, thamSo, 1);
      if (e.ma === 'PHIEN_HET_HAN') usePhien.getState().dangXuat();
      if (e.ma === 'THIET_BI_KHOA') { usePhien.getState().dangXuat(); bao(e.message, 'loi'); }
      if (e.ma === 'NGOAI_VUNG') { useViTri.setState({ tt: 'NGOAI_VUNG' }); useViTri.getState().do(); }
      if (e.ma === 'THIET_BI_CHO') useViTri.setState({ tt: 'CHO_DUYET' });
      if (e.ma === 'CHUA_CO_NGUOI_BAN') { usePhien.setState({ nguoiBan: null }); luuPhien(); }
    }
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
export interface Khach { sdt: string; ten: string; danhXung: DanhXung; thanThiet: boolean; le: boolean }
export interface HoaDon { bat: boolean; nguoi_mua: string; ten_cty: string; mst: string; email: string; dia_chi: string; ghi_chu: string }
export interface DonGiu { khoa: string; luc: number; batDau: number | null; dong: DongGio[]; khach: Khach; hoaDon: HoaDon }
const HOA_DON_TRONG: HoaDon = { bat: false, nguoi_mua: '', ten_cty: '', mst: '', email: '', dia_chi: '', ghi_chu: '' };
const GIO_TRONG = { dong: [] as DongGio[], khach: { sdt: '', ten: '', danhXung: '', thanThiet: false, le: false } as Khach, hoaDon: HOA_DON_TRONG, hinhThuc: '', khachDua: '', ck: null as ChietKhau | null, batDau: null as number | null, giu: [] as DonGiu[] };
interface KhoGio {
  dong: DongGio[]; khach: Khach; hoaDon: HoaDon; hinhThuc: string; khachDua: string; ck: ChietKhau | null; batDau: number | null; giu: DonGiu[];
  khoiPhuc: () => Promise<void>;
  them: (b: string, sl?: number) => void;
  datSl: (b: string, sl: number) => void;
  datKhach: (k: Partial<Khach>) => void;
  datHoaDon: (h: Partial<HoaDon>) => void;
  datTra: (t: { hinhThuc?: string; khachDua?: string }) => void;
  datCk: (ck: ChietKhau | null) => void;
  lamTrong: () => void;
  giuDon: () => void;
  layDonGiu: (khoa: string) => void;
}
const luuGio = (s: KhoGio) => ghi('pos.gio', { dong: s.dong, khach: s.khach, hoaDon: s.hoaDon, hinhThuc: s.hinhThuc, khachDua: s.khachDua, ck: s.ck, batDau: s.batDau, giu: s.giu });
export const useGio = create<KhoGio>((set, get) => ({
  ...GIO_TRONG,
  khoiPhuc: async () => {
    const l = await doc<any>('pos.gio');
    if (l?.dong) set({ dong: l.dong, khach: { ...GIO_TRONG.khach, ...(l.khach || {}) }, hoaDon: { ...HOA_DON_TRONG, ...(l.hoaDon || {}) }, hinhThuc: l.hinhThuc || '', khachDua: l.khachDua || '', ck: l.ck || null, batDau: l.batDau || null, giu: l.giu || [] });
  },
  them: (b, sl = 1) => {
    const co = get().dong.find((d) => d.b === b);
    const dong = co ? get().dong.map((d) => (d.b === b ? { ...d, sl: d.sl + sl } : d)) : [...get().dong, { b, sl }];
    set({ dong, batDau: get().batDau || Date.now() }); luuGio(get());
  },
  datSl: (b, sl) => { const dong = sl <= 0 ? get().dong.filter((d) => d.b !== b) : get().dong.map((d) => (d.b === b ? { ...d, sl } : d)); set({ dong }); luuGio(get()); },
  datKhach: (k) => { set({ khach: { ...get().khach, ...k } }); luuGio(get()); },
  datHoaDon: (h) => { set({ hoaDon: { ...get().hoaDon, ...h } }); luuGio(get()); },
  datTra: (t) => { set(t); luuGio(get()); },
  datCk: (ck) => { set({ ck }); luuGio(get()); },
  lamTrong: () => { set({ ...GIO_TRONG, giu: get().giu }); luuGio(get()); },
  // Khách phân vân: cất giỏ lại, bán cho khách sau, rồi mở ra tiếp
  giuDon: () => {
    const s = get(); if (!s.dong.length) return;
    const moi: DonGiu = { khoa: taoId(), luc: Date.now(), batDau: s.batDau, dong: s.dong, khach: s.khach, hoaDon: s.hoaDon };
    set({ ...GIO_TRONG, giu: [moi, ...s.giu].slice(0, 20) }); luuGio(get());
  },
  layDonGiu: (khoa) => {
    const s = get(); const d = s.giu.find((x) => x.khoa === khoa); if (!d) return;
    if (s.dong.length) get().giuDon();
    set({ dong: d.dong, khach: { ...GIO_TRONG.khach, ...d.khach }, hoaDon: d.hoaDon, hinhThuc: '', khachDua: '', batDau: d.batDau, ck: null, giu: get().giu.filter((x) => x.khoa !== khoa) }); luuGio(get());
  },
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
export interface ViecCho { khoa: string; ham: 'pos_tao_don' | 'pos_doi_hang'; thamSo: Record<string, unknown>; maCh: string; maDon: string; tongTra: number; luc: string; loi?: string }
interface KhoHangCho { viec: ViecCho[]; dangGui: boolean; khoiPhuc: () => Promise<void>; them: (v: ViecCho) => void; guiHet: () => Promise<number> }
export const useHangCho = create<KhoHangCho>((set, get) => ({
  viec: [], dangGui: false,
  khoiPhuc: async () => { const l = await doc<ViecCho[]>('pos.cho'); if (l?.length) set({ viec: l }); },
  them: (v) => { const viec = [...get().viec, v]; set({ viec }); ghi('pos.cho', viec); },
  guiHet: async () => {
    if (get().dangGui || get().viec.length === 0) return 0;
    set({ dangGui: true }); let xong = 0;
    try {
      const p = usePhien.getState();
      for (const v of [...get().viec]) {
        if (p.nguoi?.vai_tro === 'CH' && p.nguoi.loai === 'TK' && v.maCh !== p.maCh) continue;   // đơn của cửa hàng khác: chờ đúng tài khoản
        try {
          await goiPos(v.ham, v.thamSo);
          xong++;
          const viec = get().viec.filter((x) => x.khoa !== v.khoa); set({ viec }); ghi('pos.cho', viec);
        } catch (e) {
          if (e instanceof LoiApi && e.ma === 'MAT_MANG') break;          // vẫn mất mạng: để lần sau
          if (e instanceof LoiApi && ['PHIEN_HET_HAN', 'THIET_BI_KHOA', 'THIET_BI_CHO', 'QUA_GIO'].includes(e.ma)) break;
          const viec = get().viec.map((x) => (x.khoa === v.khoa ? { ...x, loi: e instanceof Error ? e.message : 'Lỗi' } : x));
          set({ viec }); ghi('pos.cho', viec);
        }
      }
    } finally { set({ dangGui: false }); }
    return xong;
  },
}));

// Mã biên lai kế tiếp của máy này (số đuôi chạy 01–99 trong ngày)
export async function bienLaiMoi(maCh: string, batDau: number | null): Promise<string> {
  const ngay = new Date().toDateString(); const cu = await doc<{ ngay: string; so: number }>('pos.dem');
  const so = cu?.ngay === ngay ? cu.so + 1 : 1; ghi('pos.dem', { ngay, so });
  return taoBienLai(maCh, batDau, so);
}
// Biên lai dạng chữ của đơn vừa xong, để gửi cho khách qua Zalo hoặc tin nhắn
export const vuaXong = { chu: '' };
export { taoId, tachMa };
