// Hiểu câu nói bán hàng bằng luật (không tốn phí, chạy tại máy).
// Đọc CẢ câu dài một lượt: nhiều mã, số lượng, màu, cỡ, anh/chị + tên, số điện thoại, cách trả tiền.
// Mã hàng luôn được khớp với danh mục thật: không có trong danh mục thì không tự bịa ra.
import { boDau, chuanSdt, hienSdt, sdtDung, tachMa } from './dinh-dang';
import type { SanPham } from './kho';

export type DanhXung = '' | 'ANH' | 'CHI';
export type LenhNoi =
  | { loai: 'THEM'; ungVien: SanPham[]; sl: number; moTa: string; khop: boolean; dong: string }
  | { loai: 'BO'; dong: string[]; moTa: string }
  | { loai: 'KHACH'; sdt?: string; ten?: string; danhXung?: DanhXung }
  | { loai: 'SDT_THIEU'; so: string }
  | { loai: 'THAN_THIET' }
  | { loai: 'KHACH_LE' }
  | { loai: 'XOA_CUOI' }
  | { loai: 'HINH_THUC'; hinhThuc: string }
  | { loai: 'KHACH_DUA'; soTien: number }
  | { loai: 'XONG' }
  | { loai: 'KHONG_HIEU'; cau: string; ma?: string };

// ───────── Từ vựng ─────────
const SO: Record<string, string> = { 'không': '0', 'khong': '0', 'một': '1', 'mot': '1', 'mốt': '1', 'hai': '2', 'ba': '3', 'bốn': '4', 'bon': '4', 'tư': '4', 'năm': '5', 'lăm': '5', 'sáu': '6', 'sau': '6', 'bảy': '7', 'bẩy': '7', 'bay': '7', 'tám': '8', 'tam': '8', 'chín': '9', 'chin': '9', 'mười': '10' };
// Chữ cái khi đọc thành tiếng. Một tiếng có thể là nhiều chữ; chữ nào đúng thì do danh mục thật quyết định.
const CHU_CAI: Record<string, string> = {
  'bê': 'b', 'bờ': 'b', 'bi': 'b', 'xê': 'c', 'xi': 'c', 'si': 'c', 'sê': 'c', 'cờ': 'c', 'xế': 'c', 'xe': 'c', 'đê': 'd', 'dê': 'd', 'đờ': 'd', 'dờ': 'd', 'đi': 'd', 'ê': 'e', 'ơ': 'e',
  'ép': 'f', 'ếp': 'f', 'phờ': 'f', 'gờ': 'g', 'gê': 'g', 'giê': 'g', 'gi': 'g', 'hát': 'h', 'hắt': 'h', 'hờ': 'h', 'hạt': 'h', 'ếch': 'hsx', 'ca': 'k', 'kê': 'k', 'cây': 'k', 'lờ': 'l', 'eo': 'l', 'em': 'm', 'mờ': 'm', 'mê': 'm',
  'en': 'n', 'nờ': 'n', 'an': 'n', 'in': 'n', 'pê': 'p', 'pờ': 'p', 'pi': 'p', 'quy': 'q', 'cu': 'q', 'rờ': 'r', 'ét': 's', 'ết': 's', 'ếc': 's', 'sờ': 's', 'ít': 'sx', 'ích': 'x', 'xờ': 'xs', 'xì': 'sx', 'tê': 't', 'tờ': 't', 'ti': 't', 'vê': 'v', 'vờ': 'v', 'dét': 'z',
};
const CHU_CAI_DOI: Record<string, string> = { 'e lờ': 'l', 'en lờ': 'l', 'em mờ': 'm', 'en nờ': 'n', 'ét sờ': 's', 'ích xì': 'x', 'ít xì': 'x', 'ép phờ': 'f', 'e rờ': 'r', 'a rờ': 'r' };
// Màu đơn: chữ nói → mã màu trong danh mục. "xanh rêu" phải xét trước "xanh".
const MAU_DON: [string, string, string][] = [['xanh reu', 'XR', 'Rêu'], ['nhieu mau', 'NM', 'Nhiều màu'], ['hoa van', 'HV', 'Hoa văn'], ['reu', 'XR', 'Rêu'], ['den', 'ĐN', 'Đen'], ['trang', 'TR', 'Trắng'], ['xam', 'XM', 'Xám'], ['ghi', 'XM', 'Xám'], ['vang', 'VG', 'Vàng'],
  ['hong', 'HG', 'Hồng'], ['do', 'ĐO', 'Đỏ'], ['nau', 'NU', 'Nâu'], ['kem', 'KM', 'Kem'], ['cam', 'CM', 'Cam'], ['tim', 'TM', 'Tím'], ['xanh', 'XH', 'Xanh']];
const MAU_CO_DAU = new Set(['đen', 'trắng', 'xám', 'ghi', 'vàng', 'hồng', 'đỏ', 'nâu', 'kem', 'cam', 'tím', 'xanh', 'rêu', 'den', 'trang', 'xam', 'vang', 'hong', 'nau', 'tim', 'reu', 'nhiều', 'hoa', 'do']);
const TEN_DON = new Map(MAU_DON.map((x) => [x[1], x[2]]));
const LOAI_DEM = new Set(['cái', 'chiếc', 'nón', 'mũ', 'cai', 'chiec', 'non', 'mu', 'món', 'quả']);
const CO_HOP_LE = new Set(['xs', 's', 'm', 'l', 'xl', 'xxl', '3xl', 'd']);
// Chữ kết thúc phần tên khách
const HET_TEN = new Set(['số', 'sđt', 'sdt', 'điện', 'thoại', 'khách', 'tiền', 'chuyển', 'quẹt', 'quét', 'cà', 'thẻ', 'trả', 'đưa', 'mã', 'mua', 'lấy', 'nón', 'mũ', 'cái', 'chiếc', 'xong', 'chốt', 'nhé', 'nha', 'nghe', 'rồi', 'thêm', 'và', 'này', 'kia', 'ấy', 'đó', 'với', 'cho',
  'đang', 'muốn', 'cần', 'là', 'ạ', 'ơi', 'hàng', 'lên', 'tạo', 'đơn', 'bỏ', 'xóa', 'xoá', 'gỡ', 'quen', 'gọi', 'màu', 'cỡ', 'size', 'có', 'thì', 'không', 'dùng', 'bằng', 'hóa', 'ở', 'vào', 'chọn', 'thử', 'đội', 'so', 'dien', 'khach', 'tien', 'chuyen', 'lay', 'dua', 'tra', 'quet', 'the', 'xoa', 'bo', 'them']);
const DEM_BO_QUA = new Set(['ma', 'non', 'mu', 'cho', 'lay', 'mua', 'ban', 'khach', 'hang', 'so', 'va', 'them', 'roi', 'tiep', 'la', 'nha', 'nhe', 'a', 'tao', 'don', 'gom', 'voi', 'cua', 'toi', 'em', 'da', 'vang', 'ok', 'bao', 'hiem', 'vai', 'cai', 'chiec', 'nay', 'do', 'moi', 'len', 'mot', 'luong', 'dien', 'thoai', 'ten', 'mau', 'co', 'size', 'u', 'o', 'oi', 'mc']);

// ───────── Tách câu thành từng tiếng ─────────
interface Tieng { goc: string; thuong: string; kd: string; so: string | null; dinh: boolean; dung: boolean }
const coDau = (s: string) => boDau(s) !== s.toLowerCase().replace(/đ/g, 'd');
function tachTieng(cau: string): Tieng[] {
  const ra: Tieng[] = [];
  for (const w of cau.normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(/\s+/)) {
    const manh = w.match(/\p{N}+|\p{L}+/gu) || [];
    manh.forEach((m, i) => { const thuong = m.toLowerCase(); const laSo = /^\d+$/.test(m); ra.push({ goc: m, thuong, kd: boDau(m), so: laSo ? m : SO[thuong] ?? null, dinh: i > 0, dung: false }); });
  }
  return ra;
}

// ───────── Chỉ mục mã dòng ─────────
// "MC037A" → "mc|37|a"; "XH001-118" → "xh|1|118": bỏ số 0 đầu nên đọc "MC 37 A" hay "MC không ba bảy A" đều ra
const boKhong = (s: string) => s.replace(/^0+(?=\d)/, '');
const soDo = (s: string) => s.replace(/^0+/, '');   // đang đọc dở: "không không" chưa ra số nào, chờ số sau
const khoaDong = (d: string) => (boDau(d).match(/[a-z]+|\d+/g) || []).map((x) => (/\d/.test(x) ? boKhong(x) : x)).join('|');
interface ChiMuc { khoa: Map<string, string[]>; dau: Set<string>; theoDong: Map<string, SanPham[]>; tienTo: Set<string> }
const nho = new WeakMap<object, ChiMuc>();
function chiMuc(sp: SanPham[]): ChiMuc {
  const co = nho.get(sp); if (co) return co;
  const cm: ChiMuc = { khoa: new Map(), dau: new Set(), theoDong: new Map(), tienTo: new Set() };
  for (const x of sp) {
    const d = tachMa(x.m).dong; if (!d) continue;
    const ds = cm.theoDong.get(d); if (ds) { ds.push(x); continue; }
    cm.theoDong.set(d, [x]);
    const k = khoaDong(d); if (!k) continue;
    const c = cm.khoa.get(k); if (c) c.push(d); else cm.khoa.set(k, [d]);
    for (let i = 1; i <= k.length; i++) cm.dau.add(k.slice(0, i));
    if (k.includes('|') && /^[a-z]/.test(k)) cm.tienTo.add(k.split('|')[0]);
  }
  nho.set(sp, cm); return cm;
}
// Các chữ cái mà tiếng thứ j có thể là (kèm số tiếng đã dùng)
function chuCai(t: Tieng[], j: number): [string, number][] {
  const x = t[j]; if (!x || x.dung || /^\d/.test(x.goc)) return [];
  const ra: [string, number][] = [];
  const thang = x.thuong.replace(/đ/g, 'd');
  if (/^[a-z]{1,5}$/.test(thang)) ra.push([thang, 1]);
  else if (/^[a-z]{4,}$/.test(x.kd) && t[j + 1]?.so != null) ra.push([x.kd, 1]);      // "kính 150"
  const y = t[j + 1]; const doi = y && !y.dung ? CHU_CAI_DOI[`${x.thuong} ${y.thuong}`] : undefined; if (doi) ra.push([doi, 2]);
  for (const c of CHU_CAI[x.thuong] || '') ra.push([c, 1]);
  return ra;
}
interface KhopMa { dong: string[]; het: number; du: boolean }
function timMa(t: Tieng[], i: number, cm: ChiMuc): KhopMa | null {
  const kq: { tot: KhopMa | null } = { tot: null }; let buoc = 0;
  const nhan = (k: KhopMa) => { const c = kq.tot; if (!c || k.het > c.het || (k.het === c.het && k.du && !c.du)) kq.tot = k; };
  const di = (j: number, khoa: string, nen: string, soTho: string, kieu: '' | 'A' | 'D', coSo: boolean) => {
    if (++buoc > 4000) return;
    if (khoa.endsWith('|')) { /* mới đọc toàn số 0, chưa thành mã */ }
    else if (coSo || (kieu === 'A' && khoa.length >= 3 && t.slice(i, j).every((x) => x.dinh || !coDau(x.goc)))) {
      const d = cm.khoa.get(khoa);
      if (d) {
        const dungSo = d.length > 1 ? d.filter((x) => boDau(x).replace(/[^a-z0-9]/g, '') === boDau(t.slice(i, j).map((y) => y.goc).join(''))) : d;
        nhan({ dong: dungSo.length ? dungSo : d, het: j, du: true });
      } else if (coSo && (kieu === 'D' ? cm.dau.has(khoa + '|') : cm.dau.has(khoa))) {
        const dau = kieu === 'D' ? khoa + '|' : khoa; const ds: string[] = [];
        for (const [k, v] of cm.khoa) if (k.startsWith(dau)) ds.push(...v);
        nhan({ dong: ds, het: j, du: false });
      }
    }
    const x = t[j]; if (!x || x.dung) return;
    if (x.so != null && kieu) {
      if (kieu === 'D' && (soTho + x.so).length <= 4) { const k = `${nen}|${soDo(soTho + x.so)}`; if (cm.dau.has(k)) di(j + 1, k, nen, soTho + x.so, 'D', true); }
      const truocLoaiDem = !x.dinh && t[j + 1] && LOAI_DEM.has(t[j + 1].thuong);
      if (!truocLoaiDem) { { const k = `${khoa}|${soDo(x.so)}`; if (cm.dau.has(k)) di(j + 1, k, khoa, x.so, 'D', true); } }
    }
    for (const [c, n] of chuCai(t, j)) { const k = kieu === 'D' ? `${khoa}|${c}` : khoa + c; if (cm.dau.has(k)) di(j + n, k, '', '', 'A', coSo); }
  };
  di(i, '', '', '', '', false);
  return kq.tot;
}
// Đọc giống một mã nhưng danh mục không có: trả về mã đã đọc để báo cho người bán
function maLa(t: Tieng[], i: number, cm: ChiMuc): { ma: string; het: number } | null {
  let r: { ma: string; het: number } | null = null;
  const di = (j: number, chu: string) => {
    if (r || chu.length > 5) return;
    if (chu.length >= 2 && cm.tienTo.has(chu)) { let k = j; let so = ''; while (t[k] && !t[k].dung && t[k].so != null && (so + t[k].so).length <= 4) { so += t[k].so; k++; } if (so.length >= 2) { let duoi = ''; if (t[k] && !t[k].dung && (t[k].dinh || t[k].goc.length === 1) && /^[a-z]{1,3}$/i.test(t[k].goc)) duoi = t[k++].goc; r = { ma: (chu + so + duoi).toUpperCase(), het: k }; return; } }
    for (const [c, n] of chuCai(t, j)) di(j + n, chu + c);
  };
  di(i, ''); return r;
}

// ───────── Màu ─────────
interface MauSo { ma: string; so: string }
const GHEP: Record<string, string[]> = { 'ĐXH': ['ĐN', 'XH'], 'ĐXM': ['ĐN', 'XM'], 'ĐXR': ['ĐN', 'XR'], 'ĐĐO': ['ĐN', 'ĐO'], 'ĐTR': ['ĐN', 'TR'], 'TXH': ['TR', 'XH'], 'THG': ['TR', 'HG'], 'TCM': ['TR', 'CM'], 'THV': ['TR', 'HV'], 'TĐO': ['TR', 'ĐO'], 'TVG': ['TR', 'VG'], 'TXM': ['TR', 'XM'], 'XXH': ['XM', 'XH'], 'DĐN': ['DA', 'ĐN'], 'DNU': ['DA', 'NU'], 'DXH': ['DA', 'XH'] };
const nhoMau = new Map<string, MauSo[]>();
function mauCuaSp(m: string): MauSo[] {   // "ĐO1.NU1" → đỏ 1, nâu 1;  "ĐXH1" → đen, xanh 1
  const co = nhoMau.get(m); if (co) return co;
  const ra: MauSo[] = [];
  for (const p of m.toUpperCase().match(/[^\d\s.()]+\d*/g) || []) {
    const chu = p.replace(/\d+$/, ''); const so = p.slice(chu.length); let ds = GHEP[chu];
    if (!ds) { ds = []; let c = chu; while (c.length >= 2 && TEN_DON.has(c.slice(0, 2))) { ds.push(c.slice(0, 2)); c = c.slice(2); } if (c || !ds.length) ds = [chu]; }
    ds.forEach((x, i) => ra.push({ ma: x, so: i === ds!.length - 1 && so ? String(parseInt(so, 10)) : '' }));
  }
  nhoMau.set(m, ra); return ra;
}
const hopMau = (sp: MauSo[], noi: MauSo[]) => noi.length <= sp.length && noi.every((n, i) => n.ma === sp[i].ma && (!n.so || n.so === sp[i].so));

// ───────── Lọc đúng mã theo màu, cỡ ─────────
function locSanPham(seg: Tieng[], goc: SanPham[]): { uv: SanPham[]; khop: boolean; tenMau: string; co: string } {
  const ds = seg.filter((x) => !x.dung); let uv = goc; let co = '';
  // cỡ: sau chữ cỡ/size, hoặc đứng riêng "L", "XL"
  const docCo = (j: number): [string, number] => { let s = ''; let k = j; if (ds[k]?.so === '2' || ds[k]?.so === '3') { s = ds[k].so === '2' ? 'x' : '3'; k++; } while (ds[k] && ds[k].so == null && s.length < 4) { const y = CHU_CAI_DOI[`${ds[k].thuong} ${ds[k + 1]?.thuong}`]; const c = /^[sxmld]{1,3}$/.test(ds[k].thuong) ? ds[k].thuong : y || (CHU_CAI[ds[k].thuong] || '').replace(/[^sxmld]/g, '').slice(0, 1); if (!c || !CO_HOP_LE.has((s + c).replace(/^x$/, 'xl')) && !/^x{1,2}$/.test(s + c)) break; s += c; k += y ? 2 : 1; } return CO_HOP_LE.has(s) ? [s.toUpperCase(), k] : ['', j]; };
  for (let j = 0; j < ds.length; j++) {
    const nhanCo = ['cỡ', 'size', 'sai', 'co', 'xai', 'sz'].includes(ds[j].thuong);
    if (!nhanCo && !/^(xs|s|m|l|xl|xxl|d)$/.test(ds[j].thuong)) continue;
    const [c, k] = docCo(nhanCo ? j + 1 : j); if (!c) continue;
    if (!nhanCo && (!goc.some((x) => tachMa(x.m).co.toUpperCase() === c) || (ds[k]?.so != null && goc.some((x) => tachMa(x.m).mau.toUpperCase().startsWith(c))))) continue;
    co = c; ds.splice(j, k - j); break;
  }
  // màu: gom mọi màu đã đọc theo thứ tự, kèm số ngay sau màu
  const noi: (MauSo & { ten: string; day: string[] })[] = [];
  for (let j = 0; j < ds.length; j++) {
    const hai = ds[j + 1] ? `${ds[j].kd} ${ds[j + 1].kd}` : ''; let ma = ''; let ten = ''; let n = 0;
    const m2 = MAU_DON.find((x) => x[0] === hai); const m1 = m2 ? undefined : MAU_CO_DAU.has(ds[j].thuong) ? MAU_DON.find((x) => x[0] === ds[j].kd) : undefined;
    if (m2) [ma, ten, n] = [m2[1], m2[2], 2]; else if (m1) [ma, ten, n] = [m1[1], m1[2], 1];
    else if (ds[j].thuong === 'da' && ds[j + 1] && MAU_CO_DAU.has(ds[j + 1].thuong)) [ma, ten, n] = ['DA', 'Da', 1];
    else {   // đọc thẳng mã màu in trên tem: "ĐN1", "NUXH", hoặc đuôi "P"
      const ung = [ds[j].goc.toUpperCase(), ...[...(CHU_CAI[ds[j].thuong] || '')].map((x) => x.toUpperCase())];
      const gon = ung.find((g) => /^[A-ZĐ]+$/.test(g) && goc.some((x) => (tachMa(x.m).mau.toUpperCase().match(/[^\d\s.()]+/g) || ([] as string[])).includes(g)));
      if (gon && (gon.length >= 2 || noi.length)) { const d = mauCuaSp(gon); d.slice(0, -1).forEach((x) => noi.push({ ma: x.ma, so: '', ten: TEN_DON.get(x.ma) || x.ma, day: [] })); ma = d[d.length - 1].ma; ten = TEN_DON.get(ma) || ma; n = 1; }
    }
    if (!n) continue;
    const day: string[] = []; let k = j + n; while (ds[k]?.so != null && day.length < 3) { day.push(ds[k].so as string); k++; }
    noi.push({ ma, ten, so: '', day }); j = k - 1;
  }
  let tenMau = '';
  if (noi.length) {
    // số sau màu: thử gộp các số đọc rời ("không năm hai" = 052), lấy cách đọc có thật
    const co1 = uv.map((x) => mauCuaSp(tachMa(x.m).mau));
    for (const c of noi) for (let n = c.day.length; n >= 1 && !c.so; n--) { const s = String(parseInt(c.day.slice(0, n).join(''), 10)); if (n === 1 || co1.some((m) => m.some((y) => y.ma === c.ma && y.so === s))) c.so = s; }
    let thu: MauSo[] = noi; if (thu[0].ma === 'DA' && !co1.some((m) => m[0]?.ma === 'DA')) thu = thu.slice(1);
    let hop: SanPham[] = [];
    while (thu.length) {
      const dai = thu; hop = uv.filter((x) => { const m = mauCuaSp(tachMa(x.m).mau); return m.length === dai.length && hopMau(m, dai); });
      if (!hop.length) hop = uv.filter((x) => hopMau(mauCuaSp(tachMa(x.m).mau), dai));
      if (hop.length || thu.length === 1) break; thu = thu.slice(0, -1);
    }
    uv = hop; tenMau = noi.map((c) => c.ten + (c.so ? ' ' + c.so : '')).join(' ');
  } else {
    // mã kiểu NS008F-002-36: phần màu là một con số, người bán đọc thẳng số đó
    for (let j = 0; j < ds.length; j++) { if (ds[j].so == null) continue; const s = parseInt(ds[j].so as string, 10); const hop = uv.filter((x) => /^\d+$/.test(tachMa(x.m).mau) && parseInt(tachMa(x.m).mau, 10) === s); if (hop.length) { uv = hop; tenMau = `số ${s}`; break; } }
  }
  if (co) uv = uv.filter((x) => tachMa(x.m).co.toUpperCase() === co);
  return { uv, khop: uv.length > 0, tenMau, co };
}

// "500 nghìn", "1 triệu rưỡi", "1 triệu 2", "năm trăm" → số tiền. Dưới 1.000 thì hiểu là nghìn đồng.
function docTienNoi(t: Tieng[], i: number): { tien: number; het: number } | null {
  let j = i; if (t[j]?.so == null) return null;
  let n = parseInt(t[j].so as string, 10); j++; while (t[j] && /^\d{3}$/.test(t[j].goc)) { n = n * 1000 + parseInt(t[j].goc, 10); j++; }
  let tong = 0; let cho = n; let donVi = 1;
  for (; t[j]; j++) {
    const w = t[j].thuong;
    if (w === 'trăm') { cho *= 100; donVi = 100; } else if (w === 'mươi' || w === 'chục') { const d = cho % 10; cho = cho - d + d * 10; donVi = 10; }
    else if (['nghìn', 'ngàn', 'k', 'nghin', 'ngan'].includes(w)) { tong += cho * 1000; cho = 0; donVi = 1000; }
    else if (['triệu', 'trieu', 'củ'].includes(w)) { tong += cho * 1e6; cho = 0; donVi = 1e6; }
    else if (w === 'rưỡi') { if (donVi >= 1000) tong += donVi / 2; else cho += donVi / 2; }
    else if (t[j].so != null && (donVi > 1)) { const v = parseInt(t[j].so as string, 10); if (donVi === 1e6 && v < 10 && !['trăm', 'nghìn', 'ngàn', 'mươi'].includes(t[j + 1]?.thuong)) { tong += v * 1e5; cho = 0; } else cho += v; }
    else if (w === 'đồng' || w === 'đ') { j++; break; } else break;
  }
  tong += cho; if (tong > 0 && tong < 1000) tong *= 1000; else if (cho > 0 && cho < 1000 && tong >= 1e6) tong += cho * 999;
  return tong > 0 ? { tien: tong, het: j } : null;
}
const hoaDau = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();

// Ô tên khách: gõ "a nam", "chị Lan" thì tự tách anh/chị. "Anh Thư" là tên nên giữ nguyên.
export function tachDanhXung(ten: string): { danhXung: DanhXung; ten: string } {
  const m = /^(anh|a|chị|chi|c)\s+(.*)$/i.exec(ten.normalize('NFC').trimStart());
  if (m && m[1].toLowerCase() === 'anh' && /^(thư|thi|thy|đào|thơ)(\s|$)/i.test(m[2])) return { danhXung: '', ten };
  if (m) return { danhXung: /^a/i.test(m[1]) ? 'ANH' : 'CHI', ten: m[2] };
  const goc = ten.trim().toLowerCase(); return goc === 'chị' ? { danhXung: 'CHI', ten: '' } : { danhXung: '', ten };
}
export const ghepDanhXung = (k: { danhXung?: DanhXung; ten: string }) => [k.danhXung === 'ANH' ? 'Anh' : k.danhXung === 'CHI' ? 'Chị' : '', k.ten.trim()].filter(Boolean).join(' ');

// ───────── Hiểu cả câu ─────────
export function phanTich(cau: string, sp: SanPham[]): LenhNoi[] {
  const t = tachTieng(cau); const cm = chiMuc(sp); if (!t.length) return [];
  const dung = (a: number, b: number) => { for (let i = a; i < b; i++) t[i].dung = true; };
  const ra: { luc: number; l: LenhNoi }[] = [];
  const w = (i: number) => t[i]?.thuong || ''; const kd = (i: number) => t[i]?.kd || '';

  // 1. mã hàng
  const ma: { tu: number; het: number; k: KhopMa | null; la?: string }[] = [];
  for (let i = 0; i < t.length; i++) {
    if (['cỡ', 'size', 'sai', 'xai'].includes(w(i - 1)) && !t[i].dinh) continue;   // "cỡ M XH001": chữ M là cỡ, không phải đầu mã MXH
    const truoc = ma[ma.length - 1]?.k;   // "NS011TC XH474": ngay sau mã mà đọc đúng mã màu in trên tem thì đó là màu, không phải mã mới
    if (truoc && truoc.het === i && t[i + 1]?.so != null && /^\p{L}{2,4}$/u.test(t[i].goc)) {
      let s = ''; let j = i + 1; let nhay = 0; const ds = truoc.dong.flatMap((d) => cm.theoDong.get(d) || []).map((x) => tachMa(x.m).mau.toUpperCase());
      while (t[j]?.so != null && s.length < 4) { s += t[j].so; j++; if (ds.some((m) => { const x = /^([^\d.]+)(\d+)/.exec(m); return !!x && x[1] === t[i].goc.toUpperCase() && parseInt(x[2], 10) === parseInt(s, 10); })) nhay = j; }
      if (nhay) { i = nhay - 1; continue; }
    }
    const k = timMa(t, i, cm);
    if (k) { ma.push({ tu: i, het: k.het, k }); dung(i, k.het); i = k.het - 1; continue; }
    const l = maLa(t, i, cm); if (l) { ma.push({ tu: i, het: l.het, k: null, la: l.ma }); dung(i, l.het); i = l.het - 1; }
  }

  // 2. số điện thoại: dãy số liền nhau bắt đầu bằng 0 và đủ số
  const laDt = (i: number) => t[i] && !t[i].dung && t[i].so != null;
  let coSdt = false;
  for (let i = 0; i < t.length; i++) {
    if (!laDt(i)) continue; const so0 = t[i].so as string; const sauChu = /^(thoai|sdt|la|khach|so)$/.test(kd(i - 1));
    if (!/^(0|84)/.test(so0) && !(sauChu && /^[35789]/.test(so0))) continue;
    let s = ''; let j = i; let xong = -1;
    while (laDt(j) && s.length < 12) { s += t[j].so; j++; if (sdtDung(s) || (s.length === 9 && !laDt(j) && /^[35789]/.test(s) && /(thoai|sdt)/.test(t.slice(Math.max(0, i - 4), i).map((x) => x.kd).join(' ')))) { xong = j; break; } }
    if (xong > 0) { ra.push({ luc: i, l: { loai: 'KHACH', sdt: chuanSdt(s.length === 9 ? '0' + s : s) } }); dung(i, xong); coSdt = true; i = xong - 1; continue; }
    const truocMau = i > 0 && MAU_CO_DAU.has(w(i - 1)) && !/thoai/.test(kd(i - 2));
    if (s.length >= 4 && /^0[35789]/.test(s) && !truocMau) { ra.push({ luc: i, l: { loai: 'SDT_THIEU', so: s } }); dung(i, j); i = j - 1; }
  }
  if (coSdt) for (let i = ra.length - 1; i >= 0; i--) if (ra[i].l.loai === 'SDT_THIEU') ra.splice(i, 1);

  // 3. cách trả tiền và các lệnh ngắn
  for (let i = 0; i < t.length; i++) {
    if (t[i].dung) continue; const h = `${kd(i)} ${kd(i + 1)}`; const lenh = (l: LenhNoi, n: number) => { ra.push({ luc: i, l }); dung(i, Math.min(t.length, i + n)); };
    if (h === 'chuyen khoan') lenh({ loai: 'HINH_THUC', hinhThuc: 'CHUYEN_KHOAN' }, 2);
    else if (h === 'tien mat') lenh({ loai: 'HINH_THUC', hinhThuc: 'TIEN_MAT' }, 2);
    else if (/^(quet|ca|tra|bang) the$/.test(h) && w(i + 1) !== 'thế') lenh({ loai: 'HINH_THUC', hinhThuc: 'THE' }, 2);
    else if (h === 'khach quen' || (h === 'khach than') || h === 'than thiet') lenh({ loai: 'THAN_THIET' }, kd(i + 2) === 'thiet' ? 3 : 2);
    else if (w(i) === 'khách' && w(i + 1) === 'lẻ' || h === 'khach le') lenh({ loai: 'KHACH_LE' }, 2);
    else if (w(i) === 'đưa' || h === 'khach dua') { let j = h === 'khach dua' ? i + 2 : i + 1; if (['tiền', 'em', 'tôi', 'mình', 'tờ'].includes(w(j))) j++; const m = docTienNoi(t, j); if (m && !t.slice(j, m.het).some((x) => x.dung)) { ra.push({ luc: i, l: { loai: 'KHACH_DUA', soTien: m.tien } }); dung(i, m.het); } }
  }

  // 4. anh / chị + tên
  const layTen = (j: number) => {
    const ten: string[] = [];
    while (t[j] && !t[j].dung && ten.length < 4 && !/^\d/.test(t[j].goc) && !HET_TEN.has(t[j].thuong) && !(w(j) === 'thanh' && /^toán$/.test(w(j + 1))) && !(w(j) === 'hoàn' && w(j + 1) === 'tất')) {
      if (t[j].so != null && t[j + 1] && !t[j + 1].dung && t[j + 1].so != null && !/^0/.test(t[j + 1].so as string)) break;
      if (['anh', 'chị'].includes(w(j)) && ten.length) break;
      ten.push(hoaDau(t[j].goc)); j++;
    }
    return { ten: ten.join(' '), j };
  };
  for (let i = 0; i < t.length; i++) {
    if (t[i].dung) continue; const x = w(i);
    const dx: DanhXung | null = x === 'anh' || x === 'chú' || (x === 'ông' && w(i + 1) !== 'ơi') ? 'ANH' : x === 'chị' || (x === 'chi' && !/^(tiết|phí|nhánh)$/.test(w(i + 1))) || x === 'cô' || x === 'bà' ? 'CHI' : null;
    if (dx) {
      if (x === 'anh' && w(i + 1) === 'chị') { dung(i, i + 2); i++; continue; }
      let j = i + 1; if (w(j) === 'tên') j++; if (w(j) === 'là') j++;
      const r = layTen(j); ra.push({ luc: i, l: { loai: 'KHACH', danhXung: dx, ...(r.ten ? { ten: r.ten } : {}) } }); dung(i, Math.max(r.j, i + 1)); i = Math.max(r.j, i + 1) - 1;
    } else if (x === 'tên') {
      let j = i + 1; while (['khách', 'hàng', 'là'].includes(w(j)) && !t[j].dung) j++;
      const d = w(j) === 'anh' && !/^(thư|thi|thy|đào|thơ)$/.test(w(j + 1)) ? 'ANH' : w(j) === 'chị' ? 'CHI' : ''; if (d) j++;
      const r = layTen(j); if (r.ten) { ra.push({ luc: i, l: { loai: 'KHACH', ten: r.ten, ...(d ? { danhXung: d as DanhXung } : {}) } }); dung(i, r.j); i = r.j - 1; }
    }
  }

  // 5. số lượng đứng trước mã: "hai cái MC040", "thêm 2 MC040"
  const slTruoc = new Map<number, number>();
  ma.forEach((m, n) => {
    let j = m.tu - 1; while (j >= 0 && !t[j].dung && (['mã', 'nón', 'mũ', 'bảo', 'hiểm', 'vải', 'kết'].includes(w(j)) || LOAI_DEM.has(w(j)))) j--;
    const coDem = j < m.tu - 1 && LOAI_DEM.has(w(j + 1)); const x = t[j]; if (!x || x.dung || x.so == null) return;
    const truoc = w(j - 1); const noiThem = j === 0 || ['thêm', 'và', 'với', 'lấy', 'rồi', 'bán', 'mua', 'đơn', 'them', 'va', 'cho', 'tiếp'].includes(truoc);
    if (!(noiThem || (coDem && n === 0) || (coDem && t[j - 1]?.dung && t[j - 1].so == null && n > 0 && ma[n - 1].het !== j))) return;
    const v = parseInt(x.so, 10); if (v >= 1 && v <= 99) { slTruoc.set(n, v); x.dung = true; }
  });

  // 6. màu, cỡ, số lượng đứng sau mã
  ma.forEach((m, n) => {
    const den = n + 1 < ma.length ? ma[n + 1].tu : t.length; const seg = t.slice(m.het, den);
    const boMa = [m.tu - 1, m.tu - 2, m.tu - 3].some((j, o, a) => ['bỏ', 'xóa', 'xoá', 'gỡ', 'hủy', 'huỷ'].includes(w(j)) && a.slice(0, o).every((q) => t[q] && !t[q].dung && ['mã', 'cái', 'nón', 'mũ', 'con', 'chiếc'].includes(w(q))));
    if (!m.k) { ra.push({ luc: m.tu, l: { loai: 'KHONG_HIEU', cau: m.la || '', ma: m.la } }); return; }
    let sl = slTruoc.get(n) || 1;
    for (let j = 0; j < seg.length; j++) {
      if (seg[j].dung) continue; const so = (k: number) => (seg[k] && !seg[k].dung && seg[k].so != null ? parseInt(seg[k].so as string, 10) : 0);
      const dat = (v: number, a: number, b: number) => { if (v >= 1) { sl = Math.min(99, v); for (let q = a; q < b; q++) seg[q].dung = true; } };
      if (seg[j].kd === 'so' && seg[j + 1]?.kd === 'luong') { const q = ['là', 'la'].includes(seg[j + 2]?.thuong) ? j + 3 : j + 2; if (so(q)) { dat(so(q), j, q + 1); break; } }
      if (['lấy', 'nhân', 'x', 'sl'].includes(seg[j].thuong) && so(j + 1) && (seg[j].thuong !== 'x' || seg[j + 1].dinh)) { dat(so(j + 1), j, j + 2); break; }
      if (so(j) && seg[j + 1] && !seg[j + 1].dung && LOAI_DEM.has(seg[j + 1].thuong)) { dat(so(j), j, j + 2); break; }
      if (seg[j].thuong === 'đôi' || seg[j].thuong === 'cặp') { dat(2, j, j + 1); break; }
    }
    const goc = m.k.dong.flatMap((d) => cm.theoDong.get(d) || []); const r = locSanPham(seg, goc);
    const ten = m.k.dong.length === 1 ? m.k.dong[0] : t.slice(m.tu, m.het).map((x) => (x.so != null && !/\d/.test(x.goc) ? x.so : x.goc)).join('').toUpperCase();
    const moTa = [ten, r.tenMau, r.co && `cỡ ${r.co}`].filter(Boolean).join(' · ');
    if (boMa) {
      let i = -1; ra.forEach((x, q) => { if (x.l.loai === 'THEM' && m.k!.dong.includes(x.l.dong)) i = q; });
      if (i >= 0) ra.splice(i, 1); else ra.push({ luc: m.tu, l: { loai: 'BO', dong: r.khop ? r.uv.map((x) => x.b) : goc.map((x) => x.b), moTa } });
      return;
    }
    const xep = (a: SanPham, b: SanPham) => (b.k > 0 ? 1 : 0) - (a.k > 0 ? 1 : 0) || a.m.localeCompare(b.m);
    const uv = [...(r.khop ? r.uv : goc)].sort(xep).slice(0, 12);
    ra.push({ luc: m.tu, l: { loai: 'THEM', ungVien: uv, sl, khop: r.khop, dong: m.k.dong[0], moTa: r.khop ? moTa : `${moTa} (không khớp màu/cỡ)` } });
  });
  ra.sort((a, b) => a.luc - b.luc);

  // 7. bỏ cái vừa rồi, xong
  for (let i = 0; i < t.length; i++) {
    if (t[i].dung) continue;
    if (['bỏ', 'xóa', 'xoá', 'hủy', 'gỡ', 'bo', 'xoa', 'huy'].includes(w(i)) && t.slice(i + 1, i + 5).some((x) => ['vua', 'cuoi', 'roi', 'do', 'nay'].includes(x.kd))) {
      const truoc = ra.filter((x) => x.luc < i && x.l.loai === 'THEM').pop();
      if (truoc) ra.splice(ra.indexOf(truoc), 1); else ra.push({ luc: i, l: { loai: 'XOA_CUOI' } });
      dung(i, Math.min(t.length, i + 4));
    }
  }
  const cuoi = t.slice(-5).map((x) => x.kd).join(' ');
  if (/(^| )(xong|chot don|thanh toan|hoan tat|len don|tinh tien)( roi| nhe| nha| luon| don| di| a| em)*$/.test(cuoi) || (/(^| )tao don$/.test(cuoi) && t.length > 2)) { ra.push({ luc: t.length, l: { loai: 'XONG' } }); }

  if (!ra.length && !ma.length && t.some((x) => !x.dung && !DEM_BO_QUA.has(x.kd))) return [{ loai: 'KHONG_HIEU', cau: cau.trim() }];
  return ra.map((x) => x.l);
}

// Tách câu đang nói thành từng mẩu để tô màu ngay khi nghe: mã hàng, màu, số, khách
export type LoaiMau = 'MA' | 'MAU' | 'SO' | 'SDT' | 'THUONG';
export function toMauCau(cau: string): { chu: string; loai: LoaiMau }[] {
  const ra: { chu: string; loai: LoaiMau }[] = [];
  const tu = (cau || '').split(/\s+/).filter(Boolean); const laSo = (s: string | undefined) => !!s && (/^[\d.,-]+$/.test(s) || SO[s.toLowerCase()] !== undefined);
  for (let i = 0; i < tu.length; i++) {
    const thuong = tu[i].toLowerCase().replace(/[,.;:!?]+$/, ''); const k = boDau(thuong).replace(/[^a-z0-9]/g, '');
    if (laSo(tu[i])) {   // gom các cụm số liền nhau thành số điện thoại (0903 123 456)
      let j = i; let gop = ''; while (j < tu.length && laSo(tu[j])) { gop += /\d/.test(tu[j]) ? tu[j].replace(/\D/g, '') : SO[tu[j].toLowerCase()]; j++; }
      if (gop.length >= 9) { ra.push({ chu: sdtDung(gop) ? hienSdt(gop) : gop, loai: 'SDT' }); i = j - 1; continue; }
      ra.push({ chu: tu[i], loai: 'SO' }); continue;
    }
    if (/^(anh|chị|cô|chú|chi)$/.test(thuong)) { const ten: string[] = []; let j = i + 1; while (tu[j] && ten.length < 3 && /^\p{L}+$/u.test(tu[j]) && !HET_TEN.has(tu[j].toLowerCase()) && !laSo(tu[j]) && !/^(mc|ns|xh|mh)$/i.test(tu[j])) ten.push(tu[j++]); ra.push({ chu: [tu[i], ...ten].join(' '), loai: 'SDT' }); i = j - 1; continue; }
    if (/^[a-z]{1,4}$/.test(k) && /^(mc|ns|xh|mh|dh|dxh|mcte|mhte)$/.test(k) && laSo(tu[i + 1])) { ra.push({ chu: `${tu[i]} ${tu[i + 1]}`, loai: 'MA' }); i++; continue; }
    if (/[a-z]/.test(k) && /\d/.test(k) && k.length >= 4) { ra.push({ chu: tu[i], loai: 'MA' }); continue; }
    if (MAU_CO_DAU.has(thuong)) { const sau = tu[i + 1] && /^\d+$/.test(tu[i + 1]) ? ` ${tu[++i]}` : ''; ra.push({ chu: tu[i - (sau ? 1 : 0)] + sau, loai: 'MAU' }); continue; }
    if (/^(xs|s|m|l|xl|xxl)$/.test(k)) { ra.push({ chu: tu[i], loai: 'SO' }); continue; }
    ra.push({ chu: tu[i], loai: 'THUONG' });
  }
  return ra;
}
