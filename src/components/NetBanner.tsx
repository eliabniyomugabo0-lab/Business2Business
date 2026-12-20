import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useNetwork } from '../store/network';
import { useOutbox } from '../store/outbox';
import { C, Radius, Shadows } from '../theme';

// Floating connectivity pill: warning red when offline, success green flash when back online.
export default function NetBanner() {
  const isConnected = useNetwork((s) => s.isConnected);
  const pending = useOutbox((s) => s.ops.length);
  const [showOnline, setShowOnline] = useState(false);
  const fade = useRef(new Animated.Value(0)).current;
  const prev = useRef<boolean | null>(null);

  useEffect(() => {
    if (prev.current === false && isConnected === true) {
      prev.current = isConnected;
      setShowOnline(true);
      Animated.timing(fade, { toValue: 1, duration: 250, useNativeDriver: true }).start();
      const t = setTimeout(() => {
        Animated.timing(fade, { toValue: 0, duration: 350, useNativeDriver: true }).start(() => setShowOnline(false));
      }, 2500);
      return () => clearTimeout(t);
    }
    prev.current = isConnected;
  }, [isConnected, fade]);

  if (isConnected === false) {
    return (
      <View style={s.container}>
        <View style={[s.pill, s.pillOff]}>
          <Feather name="wifi-off" size={14} color="#FFFFFF" style={s.icon} />
          <Text style={s.text}>
            Offline Mode — mutations queued locally{pending > 0 ? ` (${pending} pending)` : ''}
          </Text>
        </View>
      </View>
    );
  }

  if (showOnline) {
    return (
      <View style={s.container} pointerEvents="none">
        <Animated.View style={[s.pill, s.pillOn, { opacity: fade }]}>
          <Feather name="check-circle" size={14} color="#FFFFFF" style={s.icon} />
          <Text style={s.text}>
            Back Online — syncing{pending > 0 ? ` ${pending} queued changes` : ' data'}…
          </Text>
        </Animated.View>
      </View>
    );
  }

  return null;
}

const s = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 50,
    left: 16,
    right: 16,
    zIndex: 9999,
    alignItems: 'center',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    paddingHorizontal: 16,
    borderRadius: Radius.full,
    ...Shadows.lg,
  },
  pillOff: {
    backgroundColor: C.bad,
  },
  pillOn: {
    backgroundColor: C.ok,
  },
  icon: {
    marginRight: 8,
  },
  text: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 12.5,
    letterSpacing: 0.2,
  },
});
