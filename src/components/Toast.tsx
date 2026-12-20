import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { C, Radius, Shadows } from '../theme';

export type ToastKind = 'success' | 'info' | 'error';

export default function Toast({
  visible,
  message,
  kind = 'success',
  onHide,
}: {
  visible: boolean;
  message: string;
  kind?: ToastKind;
  onHide?: () => void;
}) {
  const opacity = useRef(new Animated.Value(0)).current;
  const offset = useRef(new Animated.Value(12)).current;

  useEffect(() => {
    if (!visible) return;
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }),
      Animated.timing(offset, { toValue: 0, duration: 200, useNativeDriver: true }),
    ]).start();
    const t = setTimeout(() => {
      Animated.parallel([
        Animated.timing(opacity, { toValue: 0, duration: 250, useNativeDriver: true }),
        Animated.timing(offset, { toValue: 8, duration: 250, useNativeDriver: true }),
      ]).start(() => onHide?.());
    }, 1800);
    return () => clearTimeout(t);
  }, [visible, message]);

  if (!visible) return null;
  const icon = kind === 'success' ? 'check-circle' : kind === 'error' ? 'alert-circle' : 'info';
  const bg = kind === 'success' ? C.dark : kind === 'error' ? C.bad : C.dark;
  return (
    <View style={s.wrap} pointerEvents="none">
      <Animated.View style={[s.pill, { backgroundColor: bg, opacity, transform: [{ translateY: offset }] }]}>
        <Feather name={icon} size={15} color="#FFFFFF" style={{ marginRight: 8 }} />
        <Text style={s.text} numberOfLines={2}>{message}</Text>
      </Animated.View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { position: 'absolute', bottom: 96, left: 16, right: 16, alignItems: 'center', zIndex: 9998 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    maxWidth: '100%',
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: Radius.full,
    ...Shadows.lg,
  },
  text: { color: '#FFFFFF', fontWeight: '700', fontSize: 13, flexShrink: 1 },
});
