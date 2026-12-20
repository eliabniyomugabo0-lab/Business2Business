import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet, Modal, Switch } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { usePrivacy } from '../store/privacy';
import { C, Radius, Shadows } from '../theme';

// Bottom consent banner — shows once until choice is stored (per policy version).
export default function ConsentBanner({ onLegal }: { onLegal: (doc: 'privacy' | 'terms') => void }) {
  const { loaded, consentedAt, version, analytics, crashReports, marketing, acceptAll, rejectAll, saveCustom } = usePrivacy();
  const [custom, setCustom] = useState(false);
  const [a, setA] = useState(true);
  const [c, setC] = useState(true);
  const [m, setM] = useState(false);

  if (!loaded || consentedAt) return null;

  return (
    <View style={s.cardWrapper}>
      <View style={s.bar}>
        <View style={s.headerRow}>
          <View style={s.iconWrap}>
            <Feather name="shield" size={18} color={C.primary} />
          </View>
          <Text style={s.title}>Privacy & Data Protection</Text>
        </View>

        <Text style={s.body}>
          TradeHub uses strictly-necessary local storage for authentication, cart, and offline ERP sync. Optional telemetry and vendor notices require your consent. Review our{' '}
          <Text style={s.link} onPress={() => onLegal('privacy')}>Privacy Policy</Text> and{' '}
          <Text style={s.link} onPress={() => onLegal('terms')}>Terms</Text>.
        </Text>

        <View style={s.row}>
          <Pressable style={s.reject} onPress={rejectAll}>
            <Text style={s.rejectT}>Reject Optional</Text>
          </Pressable>
          <Pressable style={s.custom} onPress={() => { setA(analytics); setC(crashReports); setM(marketing); setCustom(true); }}>
            <Feather name="sliders" size={14} color={C.accent} style={{ marginRight: 6 }} />
            <Text style={s.customT}>Customize</Text>
          </Pressable>
          <Pressable style={s.accept} onPress={acceptAll}>
            <Text style={s.acceptT}>Accept All</Text>
          </Pressable>
        </View>

        <Modal visible={custom} transparent animationType="fade" onRequestClose={() => setCustom(false)}>
          <View style={s.modalBg}>
            <View style={s.sheet}>
              <View style={s.sheetHeader}>
                <Text style={s.sheetTitle}>Privacy Preferences ({version ?? 'v1.2'})</Text>
                <Pressable onPress={() => setCustom(false)} style={s.closeBtn}>
                  <Feather name="x" size={20} color={C.muted} />
                </Pressable>
              </View>

              <View style={s.trow}>
                <View style={{ flex: 1, paddingRight: 12 }}>
                  <Text style={s.tlabelTitle}>Strictly Necessary</Text>
                  <Text style={s.tlabelSub}>Authentication, cart preservation, offline mutations</Text>
                </View>
                <Switch value disabled trackColor={{ false: '#CBD5E1', true: C.primary }} />
              </View>

              <View style={s.trow}>
                <View style={{ flex: 1, paddingRight: 12 }}>
                  <Text style={s.tlabelTitle}>Analytics & Insights</Text>
                  <Text style={s.tlabelSub}>Spend aggregation, seasonal inventory forecasting</Text>
                </View>
                <Switch value={a} onValueChange={setA} trackColor={{ false: '#CBD5E1', true: C.primary }} />
              </View>

              <View style={s.trow}>
                <View style={{ flex: 1, paddingRight: 12 }}>
                  <Text style={s.tlabelTitle}>Crash Reports</Text>
                  <Text style={s.tlabelSub}>Anonymized stack traces for system reliability</Text>
                </View>
                <Switch value={c} onValueChange={setC} trackColor={{ false: '#CBD5E1', true: C.primary }} />
              </View>

              <View style={s.trow}>
                <View style={{ flex: 1, paddingRight: 12 }}>
                  <Text style={s.tlabelTitle}>Supplier Notices & Offers</Text>
                  <Text style={s.tlabelSub}>Discount updates, seasonal volume promos</Text>
                </View>
                <Switch value={m} onValueChange={setM} trackColor={{ false: '#CBD5E1', true: C.primary }} />
              </View>

              <Pressable
                style={s.saveBtn}
                onPress={() => {
                  saveCustom({ analytics: a, crashReports: c, marketing: m });
                  setCustom(false);
                }}
              >
                <Text style={s.saveBtnT}>Save Preferences</Text>
              </Pressable>
            </View>
          </View>
        </Modal>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  cardWrapper: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 999,
  },
  bar: {
    backgroundColor: C.dark,
    padding: 18,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    borderTopWidth: 1,
    borderTopColor: '#334155',
    ...Shadows.lg,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(37, 99, 235, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  title: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 16,
    letterSpacing: 0.2,
  },
  body: {
    color: '#CBD5E1',
    fontSize: 13,
    lineHeight: 19,
  },
  link: {
    color: '#38BDF8',
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  row: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  reject: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#475569',
    borderRadius: Radius.md,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rejectT: {
    color: '#CBD5E1',
    fontWeight: '700',
    fontSize: 13,
  },
  custom: {
    flex: 1,
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#38BDF8',
    borderRadius: Radius.md,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(56, 189, 248, 0.08)',
  },
  customT: {
    color: '#38BDF8',
    fontWeight: '700',
    fontSize: 13,
  },
  accept: {
    flex: 1,
    backgroundColor: C.primary,
    borderRadius: Radius.md,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  acceptT: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 13,
  },
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: Radius.xxl,
    borderTopRightRadius: Radius.xxl,
    padding: 22,
    gap: 6,
    ...Shadows.lg,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: C.ink,
  },
  closeBtn: {
    padding: 4,
  },
  trow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.lineSubtle,
  },
  tlabelTitle: {
    color: C.ink,
    fontWeight: '700',
    fontSize: 14,
  },
  tlabelSub: {
    color: C.muted,
    fontSize: 12,
    marginTop: 2,
  },
  saveBtn: {
    backgroundColor: C.primary,
    borderRadius: Radius.md,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 14,
    ...Shadows.sm,
  },
  saveBtnT: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 15,
  },
});
