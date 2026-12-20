import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useOutbox } from '../store/outbox';
import { useNetwork } from '../store/network';
import { useCart } from '../store/cart';
import BottomBar from '../components/BottomBar';
import { flushOutbox, reconcile } from '../api/sync';
import { C, Radius, Shadows, Spacing } from '../theme';

export default function SyncStatusScreen({ navigation }: any) {
  const { ops, load } = useOutbox();
  const cartCount = useCart((s) => s.count());
  const isConnected = useNetwork((s) => s.isConnected);
  const lastChanged = useNetwork((s) => s.lastChanged);
  const go = (r: string) => navigation?.navigate(r);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);
  const [recon, setRecon] = useState<any>(null);

  useEffect(() => { load(); }, []);

  const sync = async () => {
    setLoading(true);
    setStatus('Flushing offline outbox mutations to ACL gateway…');
    const r = await flushOutbox().catch(() => ({ ok: 0, failed: -1 }));
    setLoading(false);
    setStatus(
      r.failed === -1
        ? 'ACL gateway unreachable. Mutations retained in local outbox safely.'
        : `Synced ${r.ok} mutation(s) successfully, ${r.failed} failed.`
    );
  };

  const check = async () => {
    setLoading(true);
    try {
      const res = await reconcile();
      setRecon(res);
      setStatus('Reconciliation complete.');
    } catch {
      setStatus('Reconciliation endpoint unreachable.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={s.container}>
      {/* Header */}
      <View style={s.headerBar}>
        <Text style={s.title}>ERP Dual-Write & Outbox</Text>
        <Text style={s.sub}>Real-time CDC connector telemetry and mutation queue monitor</Text>
      </View>

      <View style={s.content}>
        {/* Connectivity Status Card */}
        <View style={s.card}>
          <View style={s.statusRow}>
            <View
              style={[
                s.statusPill,
                isConnected === true
                  ? s.statusOnline
                  : isConnected === false
                  ? s.statusOffline
                  : s.statusChecking,
              ]}
            >
              <Feather
                name={isConnected === true ? 'wifi' : isConnected === false ? 'wifi-off' : 'loader'}
                size={14}
                color={isConnected === true ? C.okText : isConnected === false ? C.badText : C.muted}
                style={{ marginRight: 6 }}
              />
              <Text
                style={[
                  s.statusPillText,
                  {
                    color:
                      isConnected === true
                        ? C.okText
                        : isConnected === false
                        ? C.badText
                        : C.muted,
                  },
                ]}
              >
                {isConnected === null ? 'Checking Gateway' : isConnected ? 'Online & Synchronized' : 'Offline Mode'}
              </Text>
            </View>
          </View>

          <Text style={s.telemetryDetail}>
            {ops.length} mutation(s) currently queued in local outbox.{' '}
            {lastChanged ? `Last connectivity event at ${new Date(lastChanged).toLocaleTimeString()}.` : ''}
          </Text>
        </View>

        {/* Action Controls */}
        <View style={s.actionsRow}>
          <Pressable
            style={({ pressed }) => [s.primaryBtn, loading && { opacity: 0.7 }, pressed && { opacity: 0.9 }]}
            onPress={sync}
            disabled={loading}
          >
            <Feather name="refresh-cw" size={15} color="#FFFFFF" style={{ marginRight: 6 }} />
            <Text style={s.primaryBtnText}>Flush Outbox</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [s.ghostBtn, pressed && { backgroundColor: C.surfaceAlt }]}
            onPress={check}
            disabled={loading}
          >
            <Feather name="check-circle" size={15} color={C.ink} style={{ marginRight: 6 }} />
            <Text style={s.ghostBtnText}>Audit Reconcile</Text>
          </Pressable>
        </View>

        {/* Notice Message */}
        {!!status && (
          <View style={s.noticeCard}>
            <Feather name="info" size={15} color={C.infoText} style={{ marginRight: 6 }} />
            <Text style={s.noticeText}>{status}</Text>
          </View>
        )}

        {/* Reconciliation Report */}
        {!!recon && (
          <View style={s.reconCard}>
            <Text style={s.reconTitle}>Dual-Write Count Ledger</Text>
            <View style={s.reconRow}>
              <Text style={s.reconLabel}>Legacy ERP Records:</Text>
              <Text style={s.reconVal}>{recon.legacyOrders}</Text>
            </View>
            <View style={s.reconRow}>
              <Text style={s.reconLabel}>Modern Platform Records:</Text>
              <Text style={s.reconVal}>{recon.newOrders}</Text>
            </View>
            <View style={[s.reconRow, { borderBottomWidth: 0 }]}>
              <Text style={s.reconLabel}>Unreconciled Variance:</Text>
              <Text style={[s.reconVal, { color: recon.diff === 0 ? C.okText : C.badText }]}>
                {recon.diff === 0 ? '0 (Healthy ✓)' : recon.diff}
              </Text>
            </View>
          </View>
        )}

        {/* Queued Mutations Inspector */}
        <Text style={s.sectionHeader}>QUEUED OUTBOX MUTATIONS</Text>
        <FlatList
          data={ops}
          keyExtractor={(o) => o.id}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <View style={s.opCard}>
              <View style={s.opIconWrap}>
                <Feather
                  name={item.type === 'checkout' ? 'shopping-cart' : item.type === 'quote' ? 'file-text' : 'shield'}
                  size={16}
                  color={C.primary}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.opType}>{item.type.toUpperCase()} MUTATION</Text>
                <Text style={s.opDate}>Queued at {new Date(item.createdAt).toLocaleString()}</Text>
              </View>
              <View style={s.retryBadge}>
                <Text style={s.retryBadgeText}>{item.retries} retries</Text>
              </View>
            </View>
          )}
          ListEmptyComponent={
            <View style={s.healthyBox}>
              <Feather name="check" size={20} color={C.ok} style={{ marginRight: 8 }} />
              <Text style={s.healthyText}>Outbox queue is empty. Dual-write stream is fully up to date.</Text>
            </View>
          }
        />
      </View>
      <BottomBar active="More" cartCount={cartCount} onNavigate={go} onMore={() => go('Profile')} />
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },

  headerBar: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: C.line,
  },
  title: { fontSize: 20, fontWeight: '900', color: C.ink },
  sub: { color: C.muted, fontSize: 12.5, marginTop: 2 },

  content: { flex: 1, padding: Spacing.md },

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: C.line,
    ...Shadows.sm,
  },
  statusRow: { flexDirection: 'row', alignItems: 'center' },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  statusOnline: { backgroundColor: C.okBg, borderColor: C.okBorder },
  statusOffline: { backgroundColor: C.badBg, borderColor: C.badBorder },
  statusChecking: { backgroundColor: C.surfaceAlt, borderColor: C.lineStrong },
  statusPillText: { fontSize: 12.5, fontWeight: '800' },
  telemetryDetail: { color: C.muted, fontSize: 12.5, marginTop: 8, lineHeight: 18 },

  actionsRow: { flexDirection: 'row', gap: 10, marginBottom: Spacing.md },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.primary,
    borderRadius: Radius.md,
    paddingVertical: 12,
    ...Shadows.glow,
  },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13.5 },
  ghostBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: C.lineStrong,
    borderRadius: Radius.md,
    paddingVertical: 12,
  },
  ghostBtnText: { color: C.ink, fontWeight: '700', fontSize: 13.5 },

  noticeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.infoBg,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: C.infoBorder,
  },
  noticeText: { color: C.infoText, fontSize: 12.5, fontWeight: '600', flex: 1 },

  reconCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: C.line,
  },
  reconTitle: { fontSize: 14, fontWeight: '800', color: C.ink, marginBottom: 8 },
  reconRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: C.lineSubtle,
  },
  reconLabel: { fontSize: 12.5, color: C.muted },
  reconVal: { fontSize: 13, fontWeight: '800', color: C.ink },

  sectionHeader: {
    fontSize: 11,
    fontWeight: '800',
    color: C.muted,
    letterSpacing: 0.8,
    marginTop: 6,
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  opCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.md,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: C.line,
  },
  opIconWrap: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    backgroundColor: C.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  opType: { fontSize: 12.5, fontWeight: '800', color: C.ink },
  opDate: { fontSize: 11.5, color: C.muted, marginTop: 1 },
  retryBadge: {
    backgroundColor: C.surfaceAlt,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.xs,
  },
  retryBadgeText: { color: C.textSecondary, fontSize: 10.5, fontWeight: '700' },

  healthyBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: C.okBorder,
  },
  healthyText: { color: C.okText, fontSize: 12.5, fontWeight: '600', flex: 1 },
});
