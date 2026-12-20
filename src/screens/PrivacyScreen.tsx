import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet, ScrollView, Switch, Modal, TextInput } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { usePrivacy, exportMyData, deleteMyData, CONSENT_VERSION } from '../store/privacy';
import { useChat } from '../store/chat';
import { logout } from '../api/auth';
import { C, Radius, Shadows, Spacing } from '../theme';

export default function PrivacyScreen({ navigation }: any) {
  const p = usePrivacy();
  const { chatPin, setChatPin } = useChat();
  const [pinDraft, setPinDraft] = useState('');
  const [confirmDel, setConfirmDel] = useState(false);
  const [exported, setExported] = useState('');
  const [status, setStatus] = useState('');

  const doExport = async () => {
    const dump = await exportMyData();
    const keys = Object.keys((dump as any).data ?? {}).filter((k) => (dump as any).data[k]);
    setExported(
      `Exported ${keys.length} stores (${keys.join(', ') || 'none'}) at ${new Date(
        (dump as any).exportedAt
      ).toLocaleTimeString()}. Full record output to console.`
    );
    // eslint-disable-next-line no-console
    console.log('DATA_EXPORT', JSON.stringify(dump).slice(0, 4000));
    setStatus('');
  };

  const doDelete = async () => {
    await deleteMyData();
    await logout();
    setConfirmDel(false);
    navigation.replace('Landing');
  };

  return (
    <ScrollView style={s.page} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      {/* Header */}
      <View style={s.headerBar}>
        <Text style={s.title}>Privacy & Data Protection</Text>
        <Text style={s.sub}>
          GDPR/CCPA Compliance • Policy {CONSENT_VERSION} • Consented:{' '}
          {p.consentedAt ? new Date(p.consentedAt).toLocaleDateString() : 'Not recorded'}
        </Text>
      </View>

      {/* Storage & Tracking Consent */}
      <Text style={s.sectionHeader}>STORAGE & TELEMETRY PREFERENCES</Text>
      <View style={s.groupCard}>
        <View style={s.toggleRow}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={s.toggleTitle}>Strictly Necessary (Always Enabled)</Text>
            <Text style={s.toggleDesc}>Session tokens, cart persistence, offline mutation queues</Text>
          </View>
          <Switch value disabled trackColor={{ false: '#CBD5E1', true: C.primary }} />
        </View>

        <View style={s.toggleRow}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={s.toggleTitle}>Procurement Analytics</Text>
            <Text style={s.toggleDesc}>Aggregated spend distribution and seasonal inventory forecasting</Text>
          </View>
          <Switch
            value={p.analytics}
            onValueChange={(v) => p.saveCustom({ analytics: v })}
            trackColor={{ false: '#CBD5E1', true: C.primary }}
          />
        </View>

        <View style={s.toggleRow}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={s.toggleTitle}>Crash Telemetry</Text>
            <Text style={s.toggleDesc}>Stack traces and error reports for mobile platform stability</Text>
          </View>
          <Switch
            value={p.crashReports}
            onValueChange={(v) => p.saveCustom({ crashReports: v })}
            trackColor={{ false: '#CBD5E1', true: C.primary }}
          />
        </View>

        <View style={[s.toggleRow, { borderBottomWidth: 0 }]}>
          <View style={{ flex: 1, paddingRight: 10 }}>
            <Text style={s.toggleTitle}>Supplier Announcements & Promos</Text>
            <Text style={s.toggleDesc}>Special tiered bulk discounts and dock slot notifications</Text>
          </View>
          <Switch
            value={p.marketing}
            onValueChange={(v) => p.saveCustom({ marketing: v })}
            trackColor={{ false: '#CBD5E1', true: C.primary }}
          />
        </View>

        <View style={s.consentActions}>
          <Pressable style={s.actionBtnGhost} onPress={p.acceptAll}>
            <Text style={s.actionBtnGhostT}>Accept All</Text>
          </Pressable>
          <Pressable style={s.actionBtnGhost} onPress={p.rejectAll}>
            <Text style={s.actionBtnGhostT}>Reject Optional</Text>
          </Pressable>
        </View>
      </View>

      {/* Messaging & Chat Privacy */}
      <Text style={s.sectionHeader}>CHANNEL SECURITY & ENCRYPTION</Text>
      <View style={s.groupCard}>
        <View style={s.pinHeader}>
          <Feather name="lock" size={16} color={chatPin ? C.okText : C.muted} style={{ marginRight: 6 }} />
          <Text style={s.pinStatusText}>
            Channel Security PIN: <Text style={{ fontWeight: '800' }}>{chatPin ? 'Active ✓' : 'Not Set'}</Text>
          </Text>
        </View>

        <View style={s.pinInputRow}>
          <TextInput
            style={s.pinInput}
            value={pinDraft}
            onChangeText={setPinDraft}
            secureTextEntry
            keyboardType="numeric"
            placeholder="4+ digit PIN"
            placeholderTextColor={C.textMuted}
          />
          <Pressable
            style={s.pinSaveBtn}
            onPress={() => {
              if (pinDraft.length >= 4) {
                setChatPin(pinDraft);
                setPinDraft('');
                setStatus('Security PIN updated successfully.');
              }
            }}
          >
            <Text style={s.pinSaveBtnText}>Save</Text>
          </Pressable>
          {!!chatPin && (
            <Pressable
              style={s.pinRemoveBtn}
              onPress={() => {
                setChatPin(null);
                setStatus('Security PIN removed.');
              }}
            >
              <Text style={s.pinRemoveBtnText}>Remove</Text>
            </Pressable>
          )}
        </View>

        <Text style={s.mutedNotice}>
          View-once media vanishes after receipt • 15-min message edit window • Phone numbers masked behind @handles • Log exports disabled by policy.
        </Text>
      </View>

      {/* Legal Documentation */}
      <Text style={s.sectionHeader}>LEGAL INSTRUMENTS</Text>
      <View style={s.groupCard}>
        <Pressable
          style={[s.legalRow, { borderBottomWidth: 1, borderBottomColor: C.lineSubtle }]}
          onPress={() => navigation.navigate('Legal', { doc: 'privacy' })}
        >
          <Feather name="file-text" size={16} color={C.primary} style={{ marginRight: 10 }} />
          <Text style={s.legalLabel}>Privacy Policy</Text>
          <Feather name="chevron-right" size={16} color={C.textMuted} style={{ marginLeft: 'auto' }} />
        </Pressable>

        <Pressable
          style={s.legalRow}
          onPress={() => navigation.navigate('Legal', { doc: 'terms' })}
        >
          <Feather name="shield" size={16} color={C.primary} style={{ marginRight: 10 }} />
          <Text style={s.legalLabel}>Terms of Trade</Text>
          <Feather name="chevron-right" size={16} color={C.textMuted} style={{ marginLeft: 'auto' }} />
        </Pressable>
      </View>

      {/* User Data Rights */}
      <Text style={s.sectionHeader}>YOUR DATA RIGHTS</Text>
      <View style={s.groupCard}>
        <Pressable style={s.exportBtn} onPress={doExport}>
          <Feather name="download" size={15} color="#FFFFFF" style={{ marginRight: 6 }} />
          <Text style={s.exportBtnText}>Export On-Device Data Archive</Text>
        </Pressable>

        {!!exported && <Text style={s.exportedNotice}>{exported}</Text>}

        <Pressable style={s.deleteBtn} onPress={() => setConfirmDel(true)}>
          <Feather name="trash-2" size={15} color={C.bad} style={{ marginRight: 6 }} />
          <Text style={s.deleteBtnText}>Purge All Local Data & Sign Out…</Text>
        </Pressable>
      </View>

      {!!status && <Text style={s.statusToast}>{status}</Text>}

      {/* Delete Confirmation Modal */}
      <Modal visible={confirmDel} transparent animationType="fade" onRequestClose={() => setConfirmDel(false)}>
        <View style={s.modalOverlay}>
          <View style={s.modalCard}>
            <View style={s.modalWarningIcon}>
              <Feather name="alert-triangle" size={28} color={C.bad} />
            </View>
            <Text style={s.modalTitle}>Purge On-Device Storage?</Text>
            <Text style={s.modalBody}>
              This irreversibly clears your session token, cart items, outbox queues, offline messages, and local address books on this device. Issued ERP tax invoices remain preserved on the server per statutory requirements.
            </Text>

            <View style={s.modalButtons}>
              <Pressable style={s.modalCancelBtn} onPress={() => setConfirmDel(false)}>
                <Text style={s.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable style={s.modalConfirmBtn} onPress={doDelete}>
                <Text style={s.modalConfirmText}>Purge & Sign Out</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.bg },
  content: { padding: Spacing.md, paddingBottom: 40 },

  headerBar: {
    paddingHorizontal: 4,
    paddingTop: 4,
    marginBottom: Spacing.md,
  },
  title: { fontSize: 20, fontWeight: '900', color: C.ink },
  sub: { color: C.muted, fontSize: 12, marginTop: 2 },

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
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: C.line,
    ...Shadows.sm,
  },

  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.lineSubtle,
  },
  toggleTitle: { fontSize: 13.5, fontWeight: '700', color: C.ink },
  toggleDesc: { fontSize: 11.5, color: C.muted, marginTop: 2 },

  consentActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  actionBtnGhost: {
    flex: 1,
    borderWidth: 1,
    borderColor: C.lineStrong,
    borderRadius: Radius.md,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnGhostT: { color: C.ink, fontWeight: '700', fontSize: 12.5 },

  // Chat PIN
  pinHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  pinStatusText: { fontSize: 13.5, color: C.ink, fontWeight: '600' },
  pinInputRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  pinInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: C.lineStrong,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: C.surfaceAlt,
    fontSize: 14,
    color: C.ink,
  },
  pinSaveBtn: {
    backgroundColor: C.dark,
    borderRadius: Radius.md,
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  pinSaveBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13 },
  pinRemoveBtn: {
    borderWidth: 1,
    borderColor: C.lineStrong,
    borderRadius: Radius.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  pinRemoveBtnText: { color: C.bad, fontWeight: '700', fontSize: 13 },
  mutedNotice: { color: C.muted, fontSize: 11.5, marginTop: 10, lineHeight: 16 },

  // Legal Rows
  legalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  legalLabel: { fontSize: 13.5, fontWeight: '700', color: C.ink },

  // Data Rights
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.dark,
    borderRadius: Radius.md,
    paddingVertical: 12,
  },
  exportBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13.5 },
  exportedNotice: { color: C.muted, fontSize: 12, marginTop: 8, lineHeight: 17 },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.badBg,
    borderRadius: Radius.md,
    paddingVertical: 12,
    marginTop: 10,
    borderWidth: 1,
    borderColor: C.badBorder,
  },
  deleteBtnText: { color: C.badText, fontWeight: '800', fontSize: 13 },

  statusToast: { textAlign: 'center', color: C.muted, fontSize: 12, marginTop: 4 },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  modalCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    alignItems: 'center',
    ...Shadows.lg,
  },
  modalWarningIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: C.badBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  modalTitle: { fontSize: 18, fontWeight: '900', color: C.ink, textAlign: 'center' },
  modalBody: { color: C.muted, fontSize: 12.5, textAlign: 'center', marginTop: 8, lineHeight: 18 },
  modalButtons: { flexDirection: 'row', gap: 10, marginTop: 20, width: '100%' },
  modalCancelBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: C.lineStrong,
    borderRadius: Radius.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  modalCancelText: { color: C.ink, fontWeight: '700', fontSize: 13 },
  modalConfirmBtn: {
    flex: 1,
    backgroundColor: C.bad,
    borderRadius: Radius.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  modalConfirmText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13 },
});
