import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';
import { login } from '../api/auth';
import { C, Radius, Shadows, Spacing } from '../theme';

export default function AuthScreen({ navigation }: any) {
  const [orgId, setOrgId] = useState('org-001');
  const [username, setUsername] = useState('EliabDev');
  const [password, setPassword] = useState('eliabDev@123');
  const [showPw, setShowPw] = useState(false);
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [focusedField, setFocusedField] = useState<string | null>(null);

  const submit = async () => {
    if (!username.trim() || !password.trim()) {
      setError('Please provide your username and password.');
      return;
    }
    try {
      setLoading(true);
      setError('');
      await login(orgId.trim(), username, password, { persist: remember });
      navigation.replace('Catalog');
    } catch {
      setError('Sign-in failed. Please verify your credentials or use the demo seed below.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={s.page} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      {/* Top Brand Banner */}
      <View style={s.heroBand}>
        <Pressable
          style={s.backBtn}
          onPress={() => navigation.navigate('Landing')}
        >
          <Feather name="arrow-left" size={16} color="#7DD3FC" style={{ marginRight: 6 }} />
          <Text style={s.backText}>Back</Text>
        </Pressable>

        <View style={s.logoContainer}>
          <Ionicons name="cube" size={28} color="#FFFFFF" />
        </View>
        <Text style={s.brand}>TradeHub</Text>
        <Text style={s.tagline}>Enterprise B2B Wholesale Portal</Text>
      </View>

      {/* Main Authentication Card */}
      <View style={s.card}>
        <Text style={s.title}>Sign in to Workspace</Text>
        <Text style={s.sub}>Access negotiated pricing, credit limits, and orders</Text>

        {!!error && (
          <View style={s.errContainer}>
            <Feather name="alert-circle" size={16} color={C.bad} style={{ marginRight: 8 }} />
            <Text style={s.errText}>{error}</Text>
          </View>
        )}

        {/* Organization Field */}
        <Text style={s.label}>BUYER ORGANIZATION</Text>
        <View style={[s.field, focusedField === 'org' && s.fieldFocused]}>
          <Feather name="briefcase" size={18} color={focusedField === 'org' ? C.primary : C.muted} style={s.icon} />
          <TextInput
            style={s.input}
            value={orgId}
            onChangeText={setOrgId}
            onFocus={() => setFocusedField('org')}
            onBlur={() => setFocusedField(null)}
            placeholder="org-001"
            autoCapitalize="none"
            placeholderTextColor={C.textMuted}
          />
        </View>

        {/* Username Field */}
        <Text style={s.label}>USERNAME OR CORPORATE EMAIL</Text>
        <View style={[s.field, focusedField === 'user' && s.fieldFocused]}>
          <Feather name="user" size={18} color={focusedField === 'user' ? C.primary : C.muted} style={s.icon} />
          <TextInput
            style={s.input}
            value={username}
            onChangeText={setUsername}
            onFocus={() => setFocusedField('user')}
            onBlur={() => setFocusedField(null)}
            autoCapitalize="none"
            placeholder="EliabDev"
            placeholderTextColor={C.textMuted}
          />
        </View>

        {/* Password Field */}
        <Text style={s.label}>PASSWORD</Text>
        <View style={[s.field, focusedField === 'pw' && s.fieldFocused]}>
          <Feather name="lock" size={18} color={focusedField === 'pw' ? C.primary : C.muted} style={s.icon} />
          <TextInput
            style={s.input}
            value={password}
            onChangeText={setPassword}
            onFocus={() => setFocusedField('pw')}
            onBlur={() => setFocusedField(null)}
            secureTextEntry={!showPw}
            placeholder="••••••••"
            placeholderTextColor={C.textMuted}
          />
          <Pressable onPress={() => setShowPw(!showPw)} style={s.showBtn}>
            <Feather name={showPw ? 'eye-off' : 'eye'} size={18} color={C.muted} />
          </Pressable>
        </View>

        {/* Options Row */}
        <View style={s.row}>
          <Pressable style={s.remember} onPress={() => setRemember(!remember)}>
            <View style={[s.box, remember && s.boxOn]}>
              {remember && <Feather name="check" size={12} color="#FFFFFF" />}
            </View>
            <Text style={s.rememberText}>Remember session</Text>
          </Pressable>
          <Pressable>
            <Text style={s.link}>Forgot password?</Text>
          </Pressable>
        </View>

        {/* Submit Button */}
        <Pressable
          style={({ pressed }) => [s.login, loading && s.loginDim, pressed && { opacity: 0.9 }]}
          onPress={submit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Text style={s.loginText}>Sign in to Workspace</Text>
              <Feather name="arrow-right" size={18} color="#FFFFFF" style={{ marginLeft: 8 }} />
            </>
          )}
        </Pressable>

        {/* Divider */}
        <View style={s.divider}>
          <View style={s.line} />
          <Text style={s.or}>ENTERPRISE SSO</Text>
          <View style={s.line} />
        </View>

        {/* Keycloak SSO Button */}
        <Pressable
          style={({ pressed }) => [s.ssoBtn, pressed && { backgroundColor: C.surfaceAlt }]}
          accessibilityLabel="Continue with Keycloak SSO"
          accessibilityRole="button"
          onPress={() => setError('Keycloak SSO is not configured in this build — use workspace sign-in above.')}
        >
          <Feather name="key" size={17} color={C.ink} style={{ marginRight: 8 }} />
          <Text style={s.ssoText}>Continue with Keycloak SSO</Text>
        </Pressable>

        {/* Dev Seed Fast Autofill */}
        <View style={s.seedBox}>
          <View style={s.seedHeader}>
            <Feather name="terminal" size={13} color={C.primary} style={{ marginRight: 5 }} />
            <Text style={s.seedTitle}>DEMO CREDENTIALS (1-TAP AUTOFILL)</Text>
          </View>
          <Pressable
            style={s.seedChip}
            onPress={() => {
              setUsername('EliabDev');
              setPassword('eliabDev@123');
              setOrgId('org-001');
            }}
          >
            <Text style={s.seedCode}>EliabDev / eliabDev@123 (Manager)</Text>
          </Pressable>
        </View>

        {/* Footer info */}
        <View style={s.legalFooter}>
          <Text
            style={s.legalText}
            onPress={() => navigation.navigate('Legal', { doc: 'privacy' })}
          >
            Privacy Policy
          </Text>
          <Text style={{ color: C.textMuted }}>•</Text>
          <Text
            style={s.legalText}
            onPress={() => navigation.navigate('Legal', { doc: 'terms' })}
          >
            Terms of Trade
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.bg },
  content: { paddingBottom: 36 },

  heroBand: {
    backgroundColor: C.surfaceDark,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.xxl + 10,
    borderBottomLeftRadius: Radius.xxl,
    borderBottomRightRadius: Radius.xxl,
    alignItems: 'center',
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    marginBottom: Spacing.md,
    paddingVertical: 4,
  },
  backText: { color: '#7DD3FC', fontWeight: '700', fontSize: 13 },
  logoContainer: {
    width: 52,
    height: 52,
    borderRadius: Radius.lg,
    backgroundColor: C.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.glow,
  },
  brand: { color: '#FFFFFF', fontSize: 24, fontWeight: '900', marginTop: 10, letterSpacing: -0.3 },
  tagline: { color: '#94A3B8', fontSize: 13, marginTop: 4, fontWeight: '500' },

  card: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: Spacing.lg,
    marginTop: -28,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    borderWidth: 1,
    borderColor: C.line,
    ...Shadows.lg,
  },
  title: { fontSize: 22, fontWeight: '900', color: C.ink },
  sub: { color: C.muted, fontSize: 13, marginBottom: Spacing.md, marginTop: 4, lineHeight: 18 },

  errContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.badBg,
    borderWidth: 1,
    borderColor: C.badBorder,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  errText: { color: C.badText, fontSize: 13, fontWeight: '600', flex: 1 },

  label: { fontSize: 11, fontWeight: '800', color: C.muted, letterSpacing: 0.8, marginTop: 12, marginBottom: 6 },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: C.lineStrong,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    backgroundColor: C.surfaceAlt,
  },
  fieldFocused: {
    borderColor: C.primary,
    backgroundColor: '#FFFFFF',
    ...Shadows.sm,
  },
  icon: { marginRight: 10 },
  input: { flex: 1, paddingVertical: 13, fontSize: 15, color: C.ink, fontWeight: '500' },
  showBtn: { padding: 8 },

  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 14 },
  remember: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  box: {
    width: 20,
    height: 20,
    borderRadius: Radius.xs + 2,
    borderWidth: 1.5,
    borderColor: C.lineStrong,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  boxOn: { backgroundColor: C.primary, borderColor: C.primary },
  rememberText: { color: C.textSecondary, fontSize: 13, fontWeight: '600' },
  link: { color: C.primary, fontWeight: '700', fontSize: 13 },

  login: {
    flexDirection: 'row',
    backgroundColor: C.primary,
    borderRadius: Radius.md,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.lg,
    ...Shadows.glow,
  },
  loginDim: { opacity: 0.7 },
  loginText: { color: '#FFFFFF', fontWeight: '800', fontSize: 16 },

  divider: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: Spacing.lg },
  line: { flex: 1, height: 1, backgroundColor: C.line },
  or: { color: C.textMuted, fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },

  ssoBtn: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: C.lineStrong,
    borderRadius: Radius.md,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  ssoText: { fontWeight: '700', color: C.ink, fontSize: 14 },

  seedBox: {
    backgroundColor: C.primarySoft,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: C.primaryBorder,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginTop: Spacing.lg,
    alignItems: 'center',
  },
  seedHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  seedTitle: { fontSize: 11, color: C.primaryDark, fontWeight: '800', letterSpacing: 0.5 },
  seedChip: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: C.primaryBorder,
    borderRadius: Radius.full,
    paddingHorizontal: 12,
    paddingVertical: 5,
    marginTop: 4,
  },
  seedCode: { color: C.primary, fontWeight: '800', fontSize: 12 },

  legalFooter: { flexDirection: 'row', justifyContent: 'center', gap: 10, marginTop: Spacing.lg },
  legalText: { color: C.muted, fontSize: 12, fontWeight: '600' },
});
