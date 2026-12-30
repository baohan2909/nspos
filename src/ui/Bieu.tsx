// Biểu tượng nét mảnh (không dùng biểu tượng cảm xúc)
import React from 'react';
import Svg, { Circle, Path } from 'react-native-svg';
import { mau } from './mau';

const NET: Record<string, string[]> = {
  tui: ['M6 8h12l1 12H5L6 8z', 'M9 8V6a3 3 0 0 1 6 0v2'],
  hoadon: ['M7 3h10v18l-2.5-1.5L12 21l-2.5-1.5L7 21V3z', 'M10 8h4M10 12h4'],
  hop: ['M4 8l8-4 8 4v8l-8 4-8-4V8z', 'M4 8l8 4 8-4M12 12v8'],
  nguoi: ['M4 20c1.5-4 5-5 8-5s6.5 1 8 5'],
  quet: ['M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3', 'M7 12h10'],
  mic: ['M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3z', 'M5 11a7 7 0 0 0 14 0M12 18v3'],
  tim: ['M20 20l-3.5-3.5'],
  dong: ['M6 6l12 12M18 6L6 18'],
  cong: ['M12 5v14M5 12h14'],
  tru: ['M5 12h14'],
  xoa: ['M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13'],
  phai: ['M9 6l6 6-6 6'],
  trai: ['M15 6l-6 6 6 6'],
  xuong: ['M6 9l6 6 6-6'],
  tich: ['M5 12.5l4.5 4.5L19 7.5'],
  dongho: ['M12 7v5l3 2'],
  qua: ['M4 11h16v9H4zM3 7h18v4H3zM12 7v13', 'M12 7c-1.5-3-5-3-5-1s3 1 5 1zm0 0c1.5-3 5-3 5-1s-3 1-5 1z'],
  phantram: ['M6 18L18 6'],
  dienthoai: ['M6 3h4l2 5-2.5 1.5a11 11 0 0 0 5 5L16 12l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 4 5a2 2 0 0 1 2-2z'],
  lammoi: ['M20 12a8 8 0 1 1-2.3-5.6M20 4v4h-4'],
  cuahang: ['M4 9l1-5h14l1 5M5 9v11h14V9M4 9a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0A2.7 2.7 0 0 0 20 9M10 20v-6h4v6'],
  doi: ['M7 7h12l-3-3M17 17H5l3 3'],
  den: ['M13 3L5 14h6l-1 7 8-11h-6l1-7z'],
  khien: ['M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z', 'M9 12l2 2 4-4'],
  ra: ['M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10'],
  bieudo: ['M4 20V10M10 20V4M16 20v-8M22 20H2'],
  the: ['M3 6h18v12H3zM3 10h18'],
  tien: ['M3 7h18v10H3z'],
  qr: ['M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2v6h-4v-2'],
  canhbao: ['M12 4l9 16H3L12 4zM12 10v4M12 17v.5'],
  vitri: ['M12 21c4.5-4.6 7-8 7-11a7 7 0 1 0-14 0c0 3 2.5 6.4 7 11z'],
  khoa: ['M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3', 'M12 15v2'],
  may: ['M8 3h8a1.5 1.5 0 0 1 1.5 1.5v15A1.5 1.5 0 0 1 16 21H8a1.5 1.5 0 0 1-1.5-1.5v-15A1.5 1.5 0 0 1 8 3z', 'M11 18h2'],
  chiase: ['M12 15V4M8 7.5L12 3.5l4 4', 'M6 11H5v9h14v-9h-1'],
  giu: ['M7 4h10v16l-5-3.5L7 20V4z'],
  xoalui: ['M9 6h11v12H9l-6-6 6-6z', 'M12 10l4 4M16 10l-4 4'],
  mang: ['M4 9.5a12 12 0 0 1 16 0M7 13a7.5 7.5 0 0 1 10 0M10 16.4a3 3 0 0 1 4 0', 'M12 19.2v.3'],
  dieuchinh: ['M4 7h9M17 7h3M4 17h3M11 17h9'],
  anh: ['M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4'],
};
const TRON: Record<string, [number, number, number][]> = {
  nguoi: [[12, 8, 4]], tim: [[11, 11, 7]], dongho: [[12, 12, 9]], phantram: [[7, 7, 2], [17, 17, 2]], tien: [[12, 12, 2.5]], anh: [[9, 9, 1.5]], vitri: [[12, 10, 2.5]], dieuchinh: [[15, 7, 2], [9, 17, 2]],
};
export type TenBieu = keyof typeof NET;

export function Bieu({ ten, co = 24, sac = mau.chu, day = 1.8 }: { ten: string; co?: number; sac?: string; day?: number }) {
  return (
    <Svg width={co} height={co} viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0, flexGrow: 0, width: co, height: co }}>
      {(NET[ten] || []).map((d, i) => <Path key={i} d={d} stroke={sac} strokeWidth={day} strokeLinecap="round" strokeLinejoin="round" />)}
      {(TRON[ten] || []).map(([cx, cy, r], i) => <Circle key={`c${i}`} cx={cx} cy={cy} r={r} stroke={sac} strokeWidth={day} />)}
    </Svg>
  );
}
