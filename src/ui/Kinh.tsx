// Lớp kính. Web: làm mờ nền phía sau + viền sáng mép trên. Android: bề mặt trắng mờ đục (không giả kính iOS).
import React from 'react';
import { Platform, StyleProp, View, ViewStyle } from 'react-native';

export function Kinh({ style, children, toi }: { style?: StyleProp<ViewStyle>; children?: React.ReactNode; toi?: boolean }) {
  const nen: ViewStyle = Platform.OS === 'web'
    ? ({ backgroundColor: toi ? 'rgba(20,28,30,0.42)' : 'rgba(255,255,255,0.58)', backdropFilter: 'blur(22px) saturate(180%)', WebkitBackdropFilter: 'blur(22px) saturate(180%)',
         boxShadow: toi ? 'inset 0 1px 0 rgba(255,255,255,0.18)' : 'inset 0 1px 0 rgba(255,255,255,0.9), 0 10px 30px rgba(16,40,42,0.10)' } as any)
    : { backgroundColor: toi ? 'rgba(20,28,30,0.72)' : 'rgba(255,255,255,0.94)', elevation: toi ? 0 : 3, shadowColor: '#10282A', shadowOpacity: 0.1, shadowRadius: 16, shadowOffset: { width: 0, height: 8 } };
  return <View style={[{ borderWidth: 1, borderColor: toi ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.7)', overflow: 'hidden' }, nen, style]}>{children}</View>;
}
