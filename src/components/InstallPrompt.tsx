import React, { useEffect, useState } from 'react';
import { Pressable, Text, StyleSheet, Platform } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { C, Radius } from '../theme';

// Web-only PWA install banner. Renders nothing on iOS/Android or when the
// browser does not support installation. Listens for beforeinstallprompt.
export default function InstallPrompt() {
  const [deferred, setDeferred] = useState<any>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const onPrompt = (e: any) => {
      e.preventDefault();
      setDeferred(e);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, []);

  if (Platform.OS !== 'web' || !deferred || dismissed) return null;

  return (
    <Pressable
      style={s.bar}
      onPress={async () => {
        try {
          await deferred.prompt();
        } catch {
          // ignore
        } finally {
          setDeferred(null);
        }
      }}
    >
      <Feather name="download" size={15} color="#FFFFFF" style={{ marginRight: 8 }} />
      <Text style={s.text}>Install TradeHub app</Text>
      <Pressable
        onPress={(e) => {
          (e as any).stopPropagation?.();
          setDismissed(true);
        }}
        style={s.x}
        accessibilityLabel="Dismiss install prompt"
        accessibilityRole="button"
      >
        <Feather name="x" size={15} color="#FFFFFF" />
      </Pressable>
    </Pressable>
  );
}

const s = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.dark,
    paddingVertical: 9,
    paddingHorizontal: 14,
  },
  text: { color: '#FFFFFF', fontWeight: '700', fontSize: 13, flex: 1, textAlign: 'center' },
  x: { padding: 4 },
});
