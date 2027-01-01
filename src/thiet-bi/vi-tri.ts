// Lấy vị trí trên điện thoại (Android, iPhone). Android cho biết vị trí có bị phần mềm giả hay không.
import * as ViTriMay from 'expo-location';
export interface ViTri { lat: number; lng: number; sai_so: number; gia_lap: boolean; luc: number }
export type MaLoiViTri = 'TU_CHOI' | 'TAT' | 'KHONG_DO_DUOC';
export class LoiViTri extends Error { ma: MaLoiViTri; constructor(ma: MaLoiViTri) { super(ma); this.ma = ma; } }

const doi = (p: ViTriMay.LocationObject): ViTri => ({ lat: p.coords.latitude, lng: p.coords.longitude, sai_so: Math.round(p.coords.accuracy ?? 9999), gia_lap: !!(p as any).mocked, luc: p.timestamp });

export async function layViTri(_moi = false): Promise<ViTri> {
  const q = await ViTriMay.requestForegroundPermissionsAsync();
  if (!q.granted) throw new LoiViTri('TU_CHOI');
  if (!(await ViTriMay.hasServicesEnabledAsync())) throw new LoiViTri('TAT');
  const hetGio = new Promise<null>((r) => setTimeout(() => r(null), 12000));
  const p = await Promise.race([ViTriMay.getCurrentPositionAsync({ accuracy: ViTriMay.Accuracy.High }).catch(() => null), hetGio]);
  if (p) return doi(p);
  const cu = await ViTriMay.getLastKnownPositionAsync({ maxAge: 60000 });
  if (cu) return doi(cu);
  throw new LoiViTri('KHONG_DO_DUOC');
}
