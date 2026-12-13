// Quầng màu dịu phía trên màn: để kính có thứ phía sau mà khúc xạ, màn không còn phẳng xám
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

const BO: Record<string, [string, string]> = {
  nhan: ['#3FB6A8', '#CBA45A'], vang: ['#CBA45A', '#3FB6A8'], tot: ['#1F8A5B', '#3FB6A8'], hong: ['#D6006C', '#CBA45A'],
};
export function NenHao({ kieu = 'nhan', cao = 560 }: { kieu?: keyof typeof BO; cao?: number }) {
  const [a, b] = BO[kieu] || BO.nhan;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { height: cao, bottom: undefined }]}>
      <Svg width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <RadialGradient id="h1" cx="88%" cy="0%" rx="75%" ry="55%"><Stop offset="0" stopColor={a} stopOpacity={0.30} /><Stop offset="1" stopColor={a} stopOpacity={0} /></RadialGradient>
          <RadialGradient id="h2" cx="0%" cy="34%" rx="60%" ry="40%"><Stop offset="0" stopColor={b} stopOpacity={0.18} /><Stop offset="1" stopColor={b} stopOpacity={0} /></RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#h1)" />
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#h2)" />
      </Svg>
    </View>
  );
}
