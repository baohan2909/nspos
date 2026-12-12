// Lớp kính cho phần điều hướng nổi. Web: làm mờ nền phía sau. Android: bề mặt mờ đục (không giả kính iOS).
import React from 'react';
import { Platform, StyleProp, View, ViewStyle } from 'react-native';
import { mau } from './mau';

export function Kinh({ style, children }: { style?: StyleProp<ViewStyle>; children?: React.ReactNode }) {
  const nen: ViewStyle = Platform.OS === 'web'
    ? ({ backgroundColor: 'rgba(255,255,255,0.72)', backdropFilter: 'blur(22px) saturate(180%)', WebkitBackdropFilter: 'blur(22px) saturate(180%)' } as any)
    : { backgroundColor: 'rgba(255,255,255,0.96)' };
  return <View style={[{ borderWidth: 1, borderColor: mau.ke, overflow: 'hidden' }, nen, style]}>{children}</View>;
}
