import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { MAX_CONTENT_WIDTH } from '../utils/responsive';

// Centers page content on tablets, desktops, and wide browser windows
// while leaving phones full-bleed. Pure flex + maxWidth so it behaves
// identically on iOS, Android, and every browser (incl. SSR-free web).
export default function AppShell({
  children,
  style,
  maxWidth = MAX_CONTENT_WIDTH,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
  maxWidth?: number;
}) {
  return (
    <View style={s.outer}>
      <View style={[s.inner, { maxWidth }, style]}>{children}</View>
    </View>
  );
}

const s = StyleSheet.create({
  outer: { flex: 1, width: '100%', alignItems: 'center' },
  inner: { flex: 1, width: '100%', alignSelf: 'center' },
});
