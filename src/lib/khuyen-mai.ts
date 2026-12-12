// Bộ máy khuyến mãi — chuyển nguyên từ tab "Chương trình" của app chấm công (bản 10.85):
//   CT A: từ 2 sản phẩm giảm 20% tổng đơn.
//   CT B: mua 2 tặng 1 theo cụm 3 sản phẩm (quà = phần không vượt giá trung bình của 2 sản phẩm mua,
//         quà đắt hơn thì khách bù phần chênh), sản phẩm ngoài cụm giảm 20%.
//   B chỉ thắng khi tiết kiệm NHIỀU HƠN A. Thêm: khách thân thiết mua 1 sản phẩm giảm 10%.
// Hàm thuần: cùng đầu vào luôn ra cùng kết quả, chạy được trên máy bán lẫn máy chủ.

export interface CauHinhKM {
  giam_1_than_thiet: number;
  giam_tu_2: number;
  m2t1: boolean;
  loai_tru_nganh: string[];
  sale_cong_don: boolean;
}
export const CAU_HINH_MAC_DINH: CauHinhKM = {
  giam_1_than_thiet: 0.1, giam_tu_2: 0.2, m2t1: true, loai_tru_nganh: ['PK'], sale_cong_don: false,
};

export interface DonViVao { khoa: string; gia: number; laSale?: boolean; nganh?: string | null }
export type Vai = 'MUA' | 'TANG' | 'GIAM' | 'THUONG' | 'SALE' | 'NGOAI';
export interface DonViRa {
  khoa: string; gia: number; tra: number; vai: Vai;
  nhom?: number;      // số thứ tự cụm mua 2 tặng 1
  tyLe?: number;      // tỷ lệ giảm (0.2, 0.1)
  bu?: number;        // phần khách bù khi quà đắt hơn mức tặng
  mucTang?: number;   // giá trung bình của 2 sản phẩm mua trong cụm
}
export interface KetQuaKM {
  tongNiemYet: number; tongTra: number; tietKiem: number;
  phuongAn: 'KHONG' | 'THAN_THIET' | 'A' | 'B';
  ten: string;
  donVi: DonViRa[];
  traA: number | null; traB: number | null;
  soNhom: number;
  goiY: string | null;
}

interface Nhom { mua: [number, number]; nhan: number; tb: number; tietKiem: number; bu: number }

const GIOI_HAN_DUYET_HET = 14;

function nhomTotNhat(p: number[], i: number, j: number, k: number): Nhom {
  const cach: Nhom[] = [
    { mua: [i, j], nhan: k, tb: (p[i] + p[j]) / 2, tietKiem: 0, bu: 0 },
    { mua: [i, k], nhan: j, tb: (p[i] + p[k]) / 2, tietKiem: 0, bu: 0 },
    { mua: [j, k], nhan: i, tb: (p[j] + p[k]) / 2, tietKiem: 0, bu: 0 },
  ];
  let tot: Nhom | null = null;
  for (const c of cach) {
    c.tietKiem = Math.min(p[c.nhan], c.tb);
    c.bu = Math.max(0, p[c.nhan] - c.tb);
    if (!tot || c.tietKiem > tot.tietKiem) tot = c;
  }
  const t = tot as Nhom;
  if (p[t.mua[1]] > p[t.mua[0]]) t.mua = [t.mua[1], t.mua[0]];
  return t;
}

// Quy hoạch động trên tập con: chia n sản phẩm thành các cụm 3 + sản phẩm lẻ giảm theo tỷ lệ
function chiaToiUu(p: number[], tyLe: number): { tietKiem: number; nhom: Nhom[]; le: number[] } {
  const n = p.length;
  if (n > GIOI_HAN_DUYET_HET) return chiaThamLam(p, tyLe);
  const full = (1 << n) - 1;
  const dp = new Float64Array(1 << n);
  const vet: ({ le: number; con: number } | { nhom: Nhom; con: number } | null)[] = new Array(1 << n).fill(null);
  for (let mask = 1; mask <= full; mask++) {
    const bits: number[] = [];
    for (let i = 0; i < n; i++) if (mask & (1 << i)) bits.push(i);
    for (const i of bits) {
      const con = mask ^ (1 << i);
      const v = dp[con] + p[i] * tyLe;
      if (v > dp[mask]) { dp[mask] = v; vet[mask] = { le: i, con }; }
    }
    if (bits.length >= 3) {
      for (let a = 0; a < bits.length; a++) for (let b = a + 1; b < bits.length; b++) for (let c = b + 1; c < bits.length; c++) {
        const g = nhomTotNhat(p, bits[a], bits[b], bits[c]);
        const con = mask ^ (1 << bits[a]) ^ (1 << bits[b]) ^ (1 << bits[c]);
        const v = dp[con] + g.tietKiem;
        if (v > dp[mask]) { dp[mask] = v; vet[mask] = { nhom: g, con }; }
      }
    }
  }
  const nhom: Nhom[] = []; const le: number[] = [];
  let cur = full;
  while (cur > 0) {
    const t = vet[cur];
    if (!t) { for (let i = 0; i < n; i++) if (cur & (1 << i)) le.push(i); break; }   // tỷ lệ 0: phần còn lại là lẻ
    if ('le' in t) le.push(t.le); else nhom.push(t.nhom);
    cur = t.con;
  }
  nhom.sort((x, y) => y.tietKiem - x.tietKiem);
  return { tietKiem: dp[full], nhom, le };
}

// Giỏ rất lớn (trên 14 sản phẩm): xếp giá giảm dần, ghép cụm 3 liền nhau khi có lợi
function chiaThamLam(p: number[], tyLe: number): { tietKiem: number; nhom: Nhom[]; le: number[] } {
  const thuTu = p.map((_, i) => i).sort((a, b) => p[b] - p[a]);
  const nhom: Nhom[] = []; const le: number[] = []; let tietKiem = 0;
  let i = 0;
  while (i < thuTu.length) {
    if (i + 2 < thuTu.length) {
      const g = nhomTotNhat(p, thuTu[i], thuTu[i + 1], thuTu[i + 2]);
      const neuLe = (p[thuTu[i]] + p[thuTu[i + 1]] + p[thuTu[i + 2]]) * tyLe;
      if (g.tietKiem > neuLe) { nhom.push(g); tietKiem += g.tietKiem; i += 3; continue; }
    }
    le.push(thuTu[i]); tietKiem += p[thuTu[i]] * tyLe; i += 1;
  }
  return { tietKiem, nhom, le };
}

export function tinhKhuyenMai(vao: DonViVao[], cauHinh: CauHinhKM, thanThiet: boolean): KetQuaKM {
  const ch = { ...CAU_HINH_MAC_DINH, ...(cauHinh || {}) };
  const ra: DonViRa[] = vao.map((d) => ({ khoa: d.khoa, gia: d.gia, tra: d.gia, vai: 'THUONG' as Vai }));
  const hopLe: number[] = [];
  vao.forEach((d, i) => {
    if (d.laSale && !ch.sale_cong_don) { ra[i].vai = 'SALE'; return; }
    if (d.nganh && ch.loai_tru_nganh.includes(d.nganh)) { ra[i].vai = 'NGOAI'; return; }
    hopLe.push(i);
  });
  const p = hopLe.map((i) => vao[i].gia);
  const n = p.length;
  const tongHopLe = p.reduce((s, x) => s + x, 0);
  const tongNiemYet = vao.reduce((s, d) => s + d.gia, 0);
  let phuongAn: KetQuaKM['phuongAn'] = 'KHONG';
  let ten = 'Không có khuyến mãi';
  let traA: number | null = null; let traB: number | null = null; let soNhom = 0;

  if (n === 1 && thanThiet && ch.giam_1_than_thiet > 0) {
    const i = hopLe[0];
    ra[i].tra = Math.round(p[0] * (1 - ch.giam_1_than_thiet)); ra[i].vai = 'GIAM'; ra[i].tyLe = ch.giam_1_than_thiet;
    phuongAn = 'THAN_THIET'; ten = `Khách thân thiết giảm ${Math.round(ch.giam_1_than_thiet * 100)}%`;
  } else if (n >= 2 && (ch.giam_tu_2 > 0 || ch.m2t1)) {
    const tkA = tongHopLe * ch.giam_tu_2;
    traA = Math.round(tongHopLe - tkA);
    let chia: ReturnType<typeof chiaToiUu> | null = null;
    if (ch.m2t1 && n >= 3) {
      chia = chiaToiUu(p, ch.giam_tu_2);
      if (chia.nhom.length > 0) traB = Math.round(tongHopLe - chia.tietKiem);
    }
    if (chia && chia.nhom.length > 0 && chia.tietKiem > tkA + 0.5) {
      phuongAn = 'B'; soNhom = chia.nhom.length;
      ten = (soNhom > 1 ? `${soNhom} cụm mua 2 tặng 1` : 'Mua 2 tặng 1')
        + (chia.le.length && ch.giam_tu_2 > 0 ? ` + giảm ${Math.round(ch.giam_tu_2 * 100)}% sản phẩm còn lại` : '');
      chia.nhom.forEach((g, gi) => {
        for (const m of g.mua) { const i = hopLe[m]; ra[i].vai = 'MUA'; ra[i].nhom = gi + 1; ra[i].tra = p[m]; ra[i].mucTang = g.tb; }
        const i = hopLe[g.nhan];
        ra[i].vai = 'TANG'; ra[i].nhom = gi + 1; ra[i].bu = Math.round(g.bu); ra[i].tra = Math.round(g.bu); ra[i].mucTang = g.tb;
      });
      for (const l of chia.le) {
        const i = hopLe[l];
        if (ch.giam_tu_2 > 0) { ra[i].vai = 'GIAM'; ra[i].tyLe = ch.giam_tu_2; ra[i].tra = Math.round(p[l] * (1 - ch.giam_tu_2)); }
      }
    } else if (ch.giam_tu_2 > 0) {
      phuongAn = 'A'; ten = `Giảm ${Math.round(ch.giam_tu_2 * 100)}% tổng đơn`;
      hopLe.forEach((i, k) => { ra[i].vai = 'GIAM'; ra[i].tyLe = ch.giam_tu_2; ra[i].tra = Math.round(p[k] * (1 - ch.giam_tu_2)); });
    }
  }

  const tongTra = ra.reduce((s, d) => s + d.tra, 0);
  let goiY: string | null = null;
  if (n === 1 && ch.giam_tu_2 > 0) goiY = `Thêm 1 sản phẩm nữa: cả đơn giảm ${Math.round(ch.giam_tu_2 * 100)}%`;
  else if (n === 2 && ch.m2t1) goiY = `Thêm sản phẩm thứ 3 đến ${Math.round((p[0] + p[1]) / 2).toLocaleString('vi-VN')} đ: khách được tặng`;
  else if (phuongAn === 'B' && ch.m2t1 && n - soNhom * 3 === 2) goiY = 'Thêm 1 sản phẩm nữa để có thêm một cụm mua 2 tặng 1';
  return { tongNiemYet, tongTra, tietKiem: tongNiemYet - tongTra, phuongAn, ten, donVi: ra, traA, traB, soNhom, goiY };
}
