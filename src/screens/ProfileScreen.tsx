import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, StyleSheet, ScrollView, Switch } from 'react-native';
import { Feather } from '@expo/vector-icons';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSession } from '../store/session';
import { useAddresses } from '../store/addresses';
import { useChat } from '../store/chat';
import { useCart } from '../store/cart';
import BottomBar from '../components/BottomBar';
import { logout } from '../api/auth';
import { C, Radius, Shadows, Spacing } from '../theme';

const AUTO_KEY = 'b2b-auto-reorder';

export default function ProfileScreen({ navigation }: any) {
  const { orgId, role } = useSession();
  const { list, defaultId, load, setDefault } = useAddresses();
  const chatCount = useChat((s) => s.threads.length);
  const cartCount = useCart((s) => s.count());
  const go = (r: string) => navigation.navigate(r);
  const [autoReorder, setAuto] = useState(false);
  const apiUrl = (Constants.expoConfig?.extra as any)?.apiUrl ?? 'http://localhost:3001/api';

  useEffect(() => {
    load();
    AsyncStorage.getItem(AUTO_KEY)
      .then((v) => setAuto(v === '1'))
      .catch(() => {});
  }, []);

  const toggleAuto = (v: boolean) => {
    setAuto(v);
    AsyncStorage.setItem(AUTO_KEY, v ? '1' : '0').catch(() => {});
  };

  const menu: { icon: keyof typeof Feather.glyphMap; label: string; route: string; badge?: string }[] = [
    { icon: 'bar-chart-2', label: 'Procurement Intelligence', route: 'Dashboard' },
    { icon: 'message-square', label: 'Supplier Messages', route: 'Chat', badge: chatCount ? String(chatCount) : undefined },
    { icon: 'shield', label: 'Privacy, Consent & Data Rights', route: 'Privacy' },
    { icon: 'refresh-cw', label: 'ERP Sync & Outbox Monitor', route: 'SyncStatus' },
    { icon: 'camera', label: 'Warehouse Barcode Scanner', route: 'Scan' },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
    <ScrollView style={s.page} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      {/* Profile Header Hero */}
      <View style={s.heroCard}>
        <View style={s.avatarCircle}>
          <Text style={s.avatarText}>{(orgId ?? 'B')[0].toUpperCase()}</Text>
        </View>
        <Text style={s.orgName}>{orgId ?? 'TradeHub Buyer Org'}</Text>
        <View style={s.roleBadge}>
          <Feather name="shield" size={11} color="#7DD3FC" style={{ marginRight: 4 }} />
          <Text style={s.roleText}>{(role ?? 'buyer').toUpperCase()} WORKSPACE</Text>
        </View>
      </View>

      {/* Account Details Group */}
      <Text style={s.sectionHeader}>WORKSPACE CONFIGURATION</Text>
      <View style={s.groupCard}>
        <View style={s.infoRow}>
          <Text style={s.rowLabel}>ACL Gateway</Text>
          <Text style={s.rowValue} numberOfLines={1}>{apiUrl}</Text>
        </View>

        <View style={s.infoRow}>
          <Text style={s.rowLabel}>Access Roles</Text>
          <Text style={s.rowValue}>Purchaser • Approver • Comptroller</Text>
        </View>

        <View style={[s.infoRow, { borderBottomWidth: 0 }]}>
          <View style={{ flex: 1, paddingRight: 8 }}>
            <Text style={s.rowLabel}>Auto-Replenish Predictions</Text>
            <Text style={s.rowSub}>Auto-queue cart orders when stock drops below safety MOQ</Text>
          </View>
          <Switch
            value={autoReorder}
            onValueChange={toggleAuto}
            trackColor={{ false: '#CBD5E1', true: C.primary }}
          />
        </View>
      </View>

      {/* Delivery Receiving Facilities */}
      <Text style={s.sectionHeader}>DELIVERY DOCKS & WAREHOUSES</Text>
      <View style={s.groupCard}>
        {list.map((a, i) => {
          const isDefault = defaultId === a.id;
          return (
            <Pressable
              key={a.id}
              style={[s.addressRow, i < list.length - 1 && s.rowDivider]}
              onPress={() => setDefault(a.id)}
            >
              <View style={[s.radio, isDefault && s.radioActive]}>
                {isDefault && <View style={s.radioInner} />}
              </View>

              <View style={{ flex: 1, marginLeft: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={s.addressTitle}>{a.label}</Text>
                  {isDefault && (
                    <View style={s.defaultBadge}>
                      <Text style={s.defaultBadgeText}>DEFAULT DOCK</Text>
                    </View>
                  )}
                </View>
                <Text style={s.addressDetail}>{a.detail}, {a.city}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      {/* Navigation Shortcuts */}
      <Text style={s.sectionHeader}>TOOLS & SETTINGS</Text>
      <View style={s.groupCard}>
        {menu.map((m, i) => (
          <Pressable
            key={m.route}
            style={({ pressed }) => [
              s.menuItem,
              i < menu.length - 1 && s.rowDivider,
              pressed && { backgroundColor: C.surfaceAlt },
            ]}
            onPress={() => navigation.navigate(m.route)}
          >
            <View style={s.menuIconWrap}>
              <Feather name={m.icon} size={17} color={C.primary} />
            </View>

            <Text style={s.menuLabel}>{m.label}</Text>

            {!!m.badge && (
              <View style={s.menuBadge}>
                <Text style={s.menuBadgeText}>{m.badge}</Text>
              </View>
            )}

            <Feather name="chevron-right" size={17} color={C.textMuted} style={{ marginLeft: 6 }} />
          </Pressable>
        ))}
      </View>

      {/* Logout Action */}
      <Pressable
        style={({ pressed }) => [s.logoutBtn, pressed && { opacity: 0.85 }]}
        accessibilityLabel="Sign out of workspace"
        accessibilityRole="button"
        onPress={async () => {
          await logout();
          navigation.replace('Auth');
        }}
      >
        <Feather name="log-out" size={16} color={C.bad} style={{ marginRight: 6 }} />
        <Text style={s.logoutBtnText}>Sign Out of Workspace</Text>
      </Pressable>
    </ScrollView>
      <BottomBar active="More" cartCount={cartCount} onNavigate={go} onMore={() => {}} />
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.bg },
  content: { padding: Spacing.md, paddingBottom: 40 },

  // Hero Card
  heroCard: {
    backgroundColor: C.surfaceDark,
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  avatarCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: C.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.glow,
  },
  avatarText: { color: '#FFFFFF', fontSize: 26, fontWeight: '900' },
  orgName: { color: '#FFFFFF', fontSize: 19, fontWeight: '900', marginTop: 10 },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(56, 189, 248, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.4)',
    borderRadius: Radius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginTop: 6,
  },
  roleText: { color: '#7DD3FC', fontSize: 10.5, fontWeight: '800', letterSpacing: 0.8 },

  sectionHeader: {
    fontSize: 11,
    fontWeight: '800',
    color: C.muted,
    letterSpacing: 0.8,
    marginTop: 10,
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  groupCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.xl,
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: C.line,
    ...Shadows.sm,
  },

  // Row items
  infoRow: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.lineSubtle,
  },
  rowLabel: { fontSize: 13.5, fontWeight: '700', color: C.ink },
  rowValue: { fontSize: 12.5, color: C.muted, marginTop: 2 },
  rowSub: { fontSize: 11.5, color: C.muted, marginTop: 2 },

  // Addresses
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: C.lineSubtle },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: C.lineStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: { borderColor: C.primary },
  radioInner: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.primary },
  addressTitle: { fontSize: 13.5, fontWeight: '700', color: C.ink },
  defaultBadge: {
    backgroundColor: C.okBg,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.xs,
  },
  defaultBadgeText: { color: C.okText, fontSize: 9.5, fontWeight: '800' },
  addressDetail: { color: C.muted, fontSize: 12, marginTop: 1 },

  // Menu items
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
  },
  menuIconWrap: {
    width: 32,
    height: 32,
    borderRadius: Radius.md,
    backgroundColor: C.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  menuLabel: { flex: 1, fontSize: 13.5, fontWeight: '700', color: C.ink },
  menuBadge: {
    backgroundColor: C.primary,
    borderRadius: Radius.full,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  menuBadgeText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },

  // Logout
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.badBg,
    borderRadius: Radius.lg,
    paddingVertical: 14,
    marginTop: 6,
    borderWidth: 1,
    borderColor: C.badBorder,
  },
  logoutBtnText: { color: C.badText, fontWeight: '800', fontSize: 14 },
});
