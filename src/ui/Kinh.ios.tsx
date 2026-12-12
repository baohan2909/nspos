// iPhone: kính Liquid Glass thật (iOS 26 trở lên); máy cũ hơn dùng lớp mờ của hệ thống
import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { mau } from './mau';

const coKinh = (() => { try { return isLiquidGlassAvailable(); } catch { return false; } })();

export function Kinh({ style, children }: { style?: StyleProp<ViewStyle>; children?: React.ReactNode }) {
  if (coKinh) return <GlassView style={[{ overflow: 'hidden' }, style]}>{children}</GlassView>;
  return (
    <View style={[{ overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth, borderColor: mau.keDam }, style]}>
      <BlurView intensity={60} tint="light" style={StyleSheet.absoluteFill} />
      {children}
    </View>
  );
}
