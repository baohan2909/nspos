// Chốt đơn bán: dùng chung cho màn Giỏ hàng và màn Nói để bán
import { LoiApi } from './api';
import { ngayGio, sdtDung, tien } from './dinh-dang';
import { ghepDanhXung } from './giong-noi';
import { bao, baoLoi, bienLaiMoi, dongGuiDi, DonViGio, goiPos, KetQuaGio, taoId, useDanhMuc, useGio, useHangCho, usePhien, useViTri, vuaXong } from './kho';

export function mstDung(s: string) {   // kiểm số cuối của mã số thuế 10 số
  const v = s.replace(/\D/g, '').slice(0, 10); if (v.length < 10) return false;
  const t = [31, 29, 23, 19, 17, 13, 7, 5, 3].reduce((a, w, i) => a + w * Number(v[i]), 0); return 10 - (t % 11) === Number(v[9]);
}
export function gomTheoMa(donVi: DonViGio[]) {
  const m = new Map<string, { sp: DonViGio['sp']; dv: DonViGio[] }>();
  for (const d of donVi) { const g = m.get(d.sp.b); if (g) g.dv.push(d); else m.set(d.sp.b, { sp: d.sp, dv: [d] }); }
  return [...m.values()];
}
// Khách và hóa đơn đã đủ để chốt chưa. Trả về câu nhắc, hoặc '' nếu đủ.
export function thieuGi(): string {
  const { khach, hoaDon: hd } = useGio.getState(); const mst = hd.mst.trim();
  if (!khach.le && !sdtDung(khach.sdt)) return khach.sdt ? 'Số điện thoại khách chưa đúng' : 'Nhập số điện thoại khách, hoặc chọn Khách lẻ';
  if (!hd.bat) return '';
  if (!hd.ten_cty.trim() && !hd.nguoi_mua.trim()) return 'Hóa đơn cần tên công ty hoặc tên người mua';
  if (mst && !/^(\d{10}|\d{10}-\d{3}|\d{12})$/.test(mst)) return 'Mã số thuế phải có 10 số, 10 số kèm -001, hoặc 12 số';
  if (mst && !hd.ten_cty.trim()) return 'Có mã số thuế thì phải có tên công ty';
  if (hd.email.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(hd.email.trim())) return 'Email nhận hóa đơn chưa đúng';
  if (mst && !/^\d{12}$/.test(mst) && !mstDung(mst)) bao('Mã số thuế có thể sai, nhớ kiểm tra lại với khách', 'thuong');
  return '';
}
export interface TraTien { thanhToan: { hinh_thuc: string; so_tien: number }[]; dua: number | null; phaiTra: number; ckHieuLuc: number }
// Gửi đơn lên máy chủ. Xong thì dọn giỏ và trả về tham số cho màn Hoàn tất; không được thì trả null (đã báo lỗi).
export async function guiDon(gio: KetQuaGio, tt: TraTien): Promise<Record<string, string> | null> {
  const p = usePhien.getState(); const maCh = p.maCh; if (!maCh) { bao('Chưa chọn cửa hàng', 'loi'); return null; }
  const { khach, hoaDon: hd, batDau, ck, dong } = useGio.getState(); const { phaiTra, ckHieuLuc } = tt; const tenCh = p.cuaHang.find((c) => c.ma_ch === maCh)?.ten || '';
  const id = taoId(); const maBl = await bienLaiMoi(maCh, batDau); const diem = useViTri.getState().diem;
  const don = {
    id, ma_bien_lai: maBl, ma_ch: maCh, bat_dau: new Date(batDau || Date.now()).toISOString(), khach: { sdt: khach.le ? '' : khach.sdt, ten: ghepDanhXung(khach), than_thiet: khach.thanThiet, danh_xung: khach.danhXung },
    dong: dongGuiDi(gio.donVi), tong_tra: phaiTra, ck_dac_biet: ckHieuLuc, ck_id: ckHieuLuc > 0 ? ck?.id : null,
    phuong_an: gio.kq.phuongAn, giai_thich: { ten: gio.kq.ten, tra_a: gio.kq.traA, tra_b: gio.kq.traB, tiet_kiem: gio.kq.tietKiem },
    thanh_toan: tt.thanhToan, khach_dua: tt.dua, hoa_don: hd.bat ? { nguoi_mua: hd.nguoi_mua, ten_cty: hd.ten_cty, mst: hd.mst.trim(), email: hd.email, dia_chi: hd.dia_chi, ghi_chu: hd.ghi_chu } : null, may_luc: new Date().toISOString(),
  };
  let choGui = false; let maDon = '';
  try {
    const r = await goiPos<any>('pos_tao_don', { p_don: don });
    if (r && r.ok === false) { bao(r.loi || 'Không tạo được đơn', 'loi'); if (r.ma_loi === 'CK_HET_HAN' && ck) useGio.getState().datCk({ ...ck, trangThai: 'HET_HAN' }); return null; }
    maDon = r.ma_don;
  } catch (e) {
    if (e instanceof LoiApi && e.ma === 'MAT_MANG' && ckHieuLuc === 0) {   // mất mạng: giữ đơn kèm vị trí lúc bán, tự gửi sau
      useHangCho.getState().them({ khoa: id, ham: 'pos_tao_don', maCh, maDon: maBl, tongTra: phaiTra, luc: new Date().toISOString(),
        thamSo: { p_don: { ...don, tre: true, nguoi_ban: p.nguoiBan?.ma, nhan_vien: p.nguoiBan?.ten, vi_tri: diem ? { lat: diem.lat, lng: diem.lng, sai_so: diem.sai_so } : null } } });
      choGui = true;
    } else { baoLoi(e); return null; }
  }
  for (const d of dong) useDanhMuc.getState().doiTon(d.b, -d.sl);
  const loi = gio.kq.tietKiem + ckHieuLuc;
  vuaXong.chu = [`NÓN SƠN · ${tenCh}`, `Biên lai ${maBl}`, ...(maDon ? [`Mã đơn ${maDon}`] : []), ngayGio(new Date()), '',
    ...gomTheoMa(gio.donVi).map((g) => `${g.sp.m} x${g.dv.length}: ${tien(g.dv.reduce((t, d) => t + d.tra, 0))}`), '',
    ...(loi > 0 ? [`Niêm yết ${tien(gio.kq.tongNiemYet)}, được giảm ${tien(loi)}`] : []), `Đã thanh toán ${tien(phaiTra)}`, '', 'Giữ biên lai này để đổi hàng. Cảm ơn quý khách!'].join('\n');
  const thoi = tt.dua ? Math.max(0, tt.dua - (tt.thanhToan.find((x) => x.hinh_thuc === 'TIEN_MAT')?.so_tien || 0)) : 0;
  useGio.getState().lamTrong();
  return { ma: maDon, bl: maBl, id, tong: String(phaiTra), thoi: String(thoi), dua: String(tt.dua || 0), sp: String(gio.soSp), cho: choGui ? '1' : '0', tk: String(loi) };
}
