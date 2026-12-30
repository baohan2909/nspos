// Bộ quét mã vạch trên iPhone/Android: dùng bộ nhận dạng của hệ thống qua expo-camera
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/ui/Chu';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Nut } from '@/ui/co-ban';
import { chu } from '@/ui/mau';

export function MayQuet({ onMa, den }: { onMa: (ma: string) => void; den?: boolean }) {
  const [quyen, xin] = useCameraPermissions();
  useEffect(() => { if (quyen && !quyen.granted && quyen.canAskAgain) xin(); }, [quyen, xin]);
  if (!quyen?.granted) {
    return (
      <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', padding: 32, gap: 14 }]}>
        <Text style={[chu.noiDung, { color: '#FFF', textAlign: 'center' }]}>App cần quyền camera để quét mã vạch.</Text>
        <Nut chu="Cho phép dùng camera" kieu="phu" onPress={() => xin()} />
      </View>
    );
  }
  return (
    <CameraView style={StyleSheet.absoluteFill} facing="back" enableTorch={!!den}
      barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'code128', 'code39', 'upc_a', 'upc_e', 'qr'] }}
      onBarcodeScanned={(r) => { if (r?.data) onMa(String(r.data)); }} />
  );
}
export const coDenPin = true;
