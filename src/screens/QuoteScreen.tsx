import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet, FlatList, ActivityIndicator } from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';
import { createQuote } from '../api/client';
import { useCart } from '../store/cart';
import { useOutbox } from '../store/outbox';
import { useSession } from '../store/session';
import { log } from '../utils/logger';
import BottomBar from '../components/BottomBar';
import { C, Radius, Shadows, Spacing } from '../theme';

export default function QuoteScreen({ navigation }: any) {
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);
  const { items, clear, total } = useCart();
  const cartCount = useCart((s) => s.count());
  const { role } = useSession();
  const enqueue = useOutbox((s) => s.enqueue);
  const go = (r: string) => navigation.navigate(r);

  const isManager = role === 'manager';

  const submit = async () => {
    try {
      setLoading(true);
      setStatus('Locking tiered pricing and evaluating credit limit…');
      const payload = {
        items: items.map((i) => ({ productId: i.productId, qty: i.qty, unitPrice: i.unitPrice })),
      };
      await createQuote(payload);
      clear();
      setStatus(
        isManager
          ? 'Quote authorized & auto-approved (Manager privilege). Convert to order below.'
          : 'RFQ submitted successfully. Your procurement manager has been notified for sign-off.'
      );
      log('quote.submitted', { count: payload.items.length, total: total() });
    } catch {
      await enqueue({
        type: 'quote',
        payload: { items: items.map((i) => ({ productId: i.productId, qty: i.qty })) },
      });
      setStatus('Offline mode. RFQ saved to Outbox — will dispatch once back online.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={s.container}>
      {/* Header */}
      <View style={s.headerBar}>
        <Text style={s.title}>Request for Quote (RFQ)</Text>
        <Text style={s.sub}>Lock contracted volume discounts for multi-item wholesale orders</Text>
      </View>

      {/* Role & Total Overview Card */}
      <View style={s.summaryCard}>
        <View style={s.cardTop}>
          <View>
            <Text style={s.summaryLabel}>Estimated Proposal Value</Text>
            <Text style={s.summaryTotal}>${total().toFixed(2)}</Text>
          </View>
          <View style={[s.roleBadge, isManager ? s.roleBadgeManager : s.roleBadgeBuyer]}>
            <Feather
              name={isManager ? 'shield' : 'user'}
              size={12}
              color={isManager ? C.okText : C.primary}
              style={{ marginRight: 4 }}
            />
            <Text style={[s.roleBadgeText, isManager ? { color: C.okText } : { color: C.primary }]}>
              {role ? role.toUpperCase() : 'BUYER'}
            </Text>
          </View>
        </View>

        <Text style={s.summaryHint}>
          {isManager
            ? '✓ As Manager, your submitted quotes bypass manual procurement queues.'
            : 'ℹ Requires procurement officer sign-off before vendor stock allocation.'}
        </Text>
      </View>

      {/* Items List */}
      <FlatList
        contentContainerStyle={s.list}
        data={items}
        keyExtractor={(i) => i.productId}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <View style={s.itemRow}>
            <View style={{ flex: 1 }}>
              <Text style={s.itemName}>{item.name}</Text>
              <Text style={s.itemMeta}>
                {item.qty} {item.unit ?? 'units'} @ ${item.unitPrice.toFixed(2)}/u
              </Text>
            </View>
            <Text style={s.itemLineTotal}>${(item.unitPrice * item.qty).toFixed(2)}</Text>
          </View>
        )}
        ListEmptyComponent={
          <View style={s.emptyBox}>
            <Feather name="inbox" size={36} color={C.textMuted} />
            <Text style={s.emptyTitle}>No lines in current proposal</Text>
            <Text style={s.emptySub}>Add bulk items with MOQ from the Catalog first.</Text>
            <Pressable
              style={s.catalogBtn}
              onPress={() => navigation.navigate('Catalog')}
            >
              <Text style={s.catalogBtnText}>Open Catalog</Text>
            </Pressable>
          </View>
        }
      />

      {/* Status Notice */}
      {!!status && (
        <View style={s.statusNotice}>
          <Feather name="info" size={15} color={C.infoText} style={{ marginRight: 6 }} />
          <Text style={s.statusText}>{status}</Text>
        </View>
      )}

      {/* Action Footer */}
      {items.length > 0 && (
        <View style={s.footer}>
          <Pressable
            style={({ pressed }) => [s.submitBtn, loading && { opacity: 0.7 }, pressed && { opacity: 0.9 }]}
            onPress={submit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Feather name="send" size={16} color="#FFFFFF" style={{ marginRight: 8 }} />
                <Text style={s.submitBtnText}>Submit RFQ for Price Lock</Text>
              </>
            )}
          </Pressable>

          <Pressable
            style={({ pressed }) => [s.directOrderBtn, pressed && { backgroundColor: C.surfaceAlt }]}
            onPress={() => navigation.navigate('Checkout')}
          >
            <Text style={s.directOrderBtnText}>Convert Directly to Purchase Order →</Text>
          </Pressable>
        </View>
      )}

      <BottomBar active="Cart" cartCount={cartCount} onNavigate={go} onMore={() => go('Profile')} />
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

  // Summary Card
  summaryCard: {
    backgroundColor: '#FFFFFF',
    margin: Spacing.md,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: C.line,
    ...Shadows.sm,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  summaryLabel: { fontSize: 11, fontWeight: '800', color: C.muted, letterSpacing: 0.8 },
  summaryTotal: { fontSize: 24, fontWeight: '900', color: C.ink, marginTop: 2 },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
  },
  roleBadgeManager: { backgroundColor: C.okBg },
  roleBadgeBuyer: { backgroundColor: C.primarySoft },
  roleBadgeText: { fontSize: 11, fontWeight: '800' },
  summaryHint: { fontSize: 12, color: C.muted, marginTop: 10, lineHeight: 17 },

  // List
  list: { paddingHorizontal: Spacing.md, paddingBottom: 16 },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: Spacing.md,
    borderRadius: Radius.md,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: C.line,
  },
  itemName: { fontSize: 13.5, fontWeight: '800', color: C.ink },
  itemMeta: { fontSize: 12, color: C.muted, marginTop: 2 },
  itemLineTotal: { fontSize: 15, fontWeight: '900', color: C.ink },

  emptyBox: { alignItems: 'center', paddingVertical: 48, paddingHorizontal: 24 },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: C.ink, marginTop: 12 },
  emptySub: { color: C.muted, fontSize: 13, textAlign: 'center', marginTop: 4 },
  catalogBtn: {
    marginTop: 14,
    backgroundColor: C.primary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: Radius.md,
  },
  catalogBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },

  statusNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: Spacing.md,
    marginBottom: 8,
    backgroundColor: C.infoBg,
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: C.infoBorder,
  },
  statusText: { color: C.infoText, fontSize: 12.5, fontWeight: '600', flex: 1 },

  // Footer Actions
  footer: {
    backgroundColor: '#FFFFFF',
    padding: Spacing.md,
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: C.line,
  },
  submitBtn: {
    flexDirection: 'row',
    backgroundColor: C.primary,
    borderRadius: Radius.md,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.glow,
  },
  submitBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 15 },
  directOrderBtn: {
    borderWidth: 1,
    borderColor: C.lineStrong,
    borderRadius: Radius.md,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  directOrderBtnText: { color: C.ink, fontWeight: '700', fontSize: 13 },
});
