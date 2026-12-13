// iPhone: kính Liquid Glass thật (iOS 26 trở lên, iOS 27 tự đẹp hơn); máy cũ hơn dùng lớp mờ của hệ thống
import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';

const coKinh = (() => { try { return isLiquidGlassAvailable(); } catch { return false; } })();

export function Kinh({ style, children, toi }: { style?: StyleProp<ViewStyle>; children?: React.ReactNode; toi?: boolean }) {
  if (coKinh) return <GlassView glassEffectStyle="regular" tintColor={toi ? 'rgba(10,16,18,0.35)' : undefined} style={[{ overflow: 'hidden' }, style]}>{children}</GlassView>;
  return (
    <View style={[{ overflow: 'hidden', borderWidth: StyleSheet.hairlineWidth, borderColor: toi ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.7)' }, style]}>
      <BlurView intensity={toi ? 40 : 70} tint={toi ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
      {children}
    </View>
  );
}
