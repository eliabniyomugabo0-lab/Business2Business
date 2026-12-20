import React from 'react';
import { View, Text, Pressable, StyleSheet, Platform } from 'react-native';
import { C, Radius, Spacing } from '../theme';
import { log } from '../utils/logger';

type Props = { children: React.ReactNode };
type State = { error: Error | null };

// Prevents a single render crash from becoming a white screen on any
// device or browser. Shows a recoverable fallback instead.
export default class ErrorBoundary extends React.Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error) {
    log('ui.crash', { message: error.message, platform: Platform.OS });
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <View style={s.page}>
        <View style={s.card}>
          <Text style={s.title}>Something went wrong</Text>
          <Text style={s.sub}>
            The app hit an unexpected error{Platform.OS === 'web' ? ' in this browser' : ''}. Your cart and
            queued orders are saved locally.
          </Text>
          <Pressable style={s.btn} onPress={() => this.setState({ error: null })}>
            <Text style={s.btnText}>Try again</Text>
          </Pressable>
        </View>
      </View>
    );
  }
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    borderWidth: 1,
    borderColor: C.line,
    alignItems: 'center',
  },
  title: { fontSize: 18, fontWeight: '900', color: C.ink },
  sub: { color: C.muted, fontSize: 13, textAlign: 'center', marginTop: 8, lineHeight: 19 },
  btn: { backgroundColor: C.primary, borderRadius: Radius.md, paddingHorizontal: 20, paddingVertical: 11, marginTop: 16 },
  btnText: { color: '#FFFFFF', fontWeight: '800' },
});
