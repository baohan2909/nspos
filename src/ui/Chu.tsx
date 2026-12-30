// Chữ và ô nhập dùng chung: giới hạn phóng chữ theo cài đặt máy để bố cục không vỡ
import React from 'react';
import { Text as T, TextInput as O, TextInputProps, TextProps } from 'react-native';
export const Text = (p: TextProps & { ref?: React.Ref<any> }) => <T maxFontSizeMultiplier={1.12} {...p} />;
export const TextInput = (p: TextInputProps & { ref?: React.Ref<any> }) => <O maxFontSizeMultiplier={1.12} {...p} />;
