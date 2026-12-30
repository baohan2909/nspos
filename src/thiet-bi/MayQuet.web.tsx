// Bộ quét mã vạch trên bản web: camera của trình duyệt + thư viện đọc mã ZXing (chạy được trên Safari iPhone)
import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/ui/Chu';
import { BrowserMultiFormatReader, IScannerControls } from '@zxing/browser';
import { BarcodeFormat, DecodeHintType } from '@zxing/library';
import { chu } from '@/ui/mau';

export function MayQuet({ onMa }: { onMa: (ma: string) => void; den?: boolean }) {
  const ref = useRef<HTMLVideoElement | null>(null); const [loi, setLoi] = useState('');
  const goi = useRef(onMa); goi.current = onMa;
  useEffect(() => {
    let dung = false; let dk: IScannerControls | undefined;
    const goiY = new Map<DecodeHintType, unknown>();
    goiY.set(DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.CODE_128, BarcodeFormat.CODE_39, BarcodeFormat.UPC_A, BarcodeFormat.QR_CODE]);
    const may = new BrowserMultiFormatReader(goiY, { delayBetweenScanAttempts: 120, delayBetweenScanSuccess: 400 });
    if (!navigator.mediaDevices?.getUserMedia) { setLoi('Trình duyệt này không cho dùng camera. Hãy gõ mã ở ô bên dưới.'); return; }
    may.decodeFromConstraints({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } }, ref.current as HTMLVideoElement,
      (kq) => { if (kq && !dung) goi.current(kq.getText()); })
      .then((c) => { dk = c; if (dung) c.stop(); })
      .catch(() => setLoi('Không mở được camera. Kiểm tra quyền camera của trình duyệt, hoặc gõ mã ở ô bên dưới.'));
    return () => { dung = true; try { dk?.stop(); } catch { /* đã dừng */ } };
  }, []);
  return (
    <View style={StyleSheet.absoluteFill}>
      <video ref={ref} muted playsInline style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      {loi ? <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', padding: 32 }]}><Text style={[chu.noiDung, { color: '#FFF', textAlign: 'center' }]}>{loi}</Text></View> : null}
    </View>
  );
}
export const coDenPin = false;
