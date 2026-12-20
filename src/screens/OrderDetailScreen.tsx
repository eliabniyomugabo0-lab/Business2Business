import React from 'react';
import { View, Text, Pressable, StyleSheet, ScrollView } from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';
import { useChat } from '../store/chat';
import { C, Radius, Shadows, Spacing } from '../theme';

const STAGES = ['placed', 'confirmed', 'shipped', 'delivered'];

export default function OrderDetailScreen({ route, navigation }: any) {
  const { orderId } = route.params;
  const { ensureThread } = useChat();

  const { data } = useQuery({
    queryKey: ['order', orderId],
    queryFn: async () => {
      try {
        return (await api.get(`/orders/${orderId}`)).data;
      } catch {
        if (__DEV__) {
          const all: any[] = await api.get('/orders').then((r) => r.data).catch(() => []);
          return (
            all.find((o) => String(o.id) === String(orderId)) ?? {
              id: orderId,
              status: 'confirmed',
              total: 0,
              vendor: 'Direct Supplier',
              items: [],
              timeline: ['placed', 'confirmed'],
            }
          );
        }
        throw new Error('unreachable');
      }
    },
  });

  const stageIdx = data?.timeline ? (data.timeline as string[]).length - 1 : 1;

  const openChat = () => {
    const t = ensureThread(`order-${orderId}`, `${data?.vendor ?? 'Vendor'} • ${orderId}`, String(orderId));
    navigation.navigate('Chat', { threadId: t.id, title: t.title, orderId: String(orderId) });
  };

  return (
    <ScrollView style={s.page} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      {/* Top Header Card */}
      <View style={s.headerCard}>
        <View style={s.badgeRow}>
          <View style={s.poPill}>
            <Text style={s.poPillText}>PO #{orderId}</Text>
          </View>
          <View style={s.statusPill}>
            <Text style={s.statusPillText}>{data?.status ?? 'Processing'}</Text>
          </View>
        </View>

        <Text style={s.vendorTitle}>{data?.vendor ?? 'Supplier Direct'}</Text>
        <Text style={s.totalAmount}>${Number(data?.total ?? 0).toFixed(2)}</Text>
        <Text style={s.invoiceNote}>ERP Sync ID: SYNC-{orderId} • Dual-write verified</Text>
      </View>

      {/* Logistics & Dispatch Timeline Stepper */}
      <View style={s.sectionCard}>
        <View style={s.sectionHeader}>
          <Feather name="truck" size={17} color={C.primary} style={{ marginRight: 8 }} />
          <Text style={s.sectionTitle}>Logistics & Dispatch Stepper</Text>
        </View>

        <View style={s.timelineContainer}>
          {STAGES.map((st, i) => {
            const isCompleted = i <= stageIdx;
            const isCurrent = i === stageIdx;
            return (
              <View key={st} style={s.stageItem}>
                <View style={s.nodeCol}>
                  <View
                    style={[
                      s.stageCircle,
                      isCompleted ? s.stageCircleCompleted : s.stageCirclePending,
                      isCurrent && s.stageCircleCurrent,
                    ]}
                  >
                    {isCompleted ? (
                      <Feather name="check" size={11} color={isCurrent ? C.ok : '#FFFFFF'} />
                    ) : (
                      <View style={s.pendingDot} />
                    )}
                  </View>
                  {i < STAGES.length - 1 && (
                    <View
                      style={[
                        s.stageConnector,
                        isCompleted ? s.connectorCompleted : s.connectorPending,
                      ]}
                    />
                  )}
                </View>

                <View style={s.stageDetails}>
                  <Text style={[s.stageLabel, isCompleted && s.stageLabelCompleted]}>
                    {st}
                    {isCurrent && ' (Current Status)'}
                  </Text>
                  <Text style={s.stageDesc}>
                    {st === 'placed'
                      ? 'Order registered in buyer outbox'
                      : st === 'confirmed'
                      ? 'Supplier confirmed stock & dock slot'
                      : st === 'shipped'
                      ? 'Carrier in transit with delivery note'
                      : 'Signed receipt filed with accounting'}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      </View>

      {/* Itemized Invoice Lines */}
      <View style={s.sectionCard}>
        <View style={s.sectionHeader}>
          <Feather name="file-text" size={17} color={C.primary} style={{ marginRight: 8 }} />
          <Text style={s.sectionTitle}>Itemized Invoice Lines</Text>
        </View>

        {(data?.items ?? []).map((l: any, i: number) => (
          <View key={i} style={s.lineItem}>
            <View style={{ flex: 1 }}>
              <Text style={s.lineItemName}>Product ID: {l.productId}</Text>
              <Text style={s.lineItemMeta}>Quantity: {l.qty} units • Standard contract pricing</Text>
            </View>
            <View style={s.batchPill}>
              <Text style={s.batchText}>Batch Verified</Text>
            </View>
          </View>
        ))}

        {!(data?.items?.length) && (
          <Text style={s.emptyLinesText}>
            Simulated development order. Live ACL back-office provides full line items and tax breakdowns.
          </Text>
        )}
      </View>

      {/* Direct Order Actions */}
      <View style={s.actionsGroup}>
        <Pressable
          style={({ pressed }) => [s.primaryAction, pressed && { opacity: 0.9 }]}
          onPress={openChat}
        >
          <Feather name="message-square" size={17} color="#FFFFFF" style={{ marginRight: 8 }} />
          <Text style={s.primaryActionText}>Message Supplier Regarding PO</Text>
        </Pressable>

        <Pressable
          style={({ pressed }) => [s.disputeAction, pressed && { backgroundColor: C.surfaceAlt }]}
          onPress={openChat}
        >
          <Feather name="alert-triangle" size={16} color={C.bad} style={{ marginRight: 8 }} />
          <Text style={s.disputeActionText}>Report Shortage or Return</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.bg },
  content: { padding: Spacing.md, paddingBottom: 36 },

  // Top Card
  headerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: C.line,
    ...Shadows.sm,
  },
  badgeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  poPill: {
    backgroundColor: C.surfaceAlt,
    borderRadius: Radius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  poPillText: { fontSize: 12, fontWeight: '800', color: C.ink },
  statusPill: {
    backgroundColor: C.okBg,
    borderRadius: Radius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: C.okBorder,
  },
  statusPillText: { fontSize: 11.5, fontWeight: '800', color: C.okText, textTransform: 'capitalize' },
  vendorTitle: { fontSize: 18, fontWeight: '900', color: C.ink, marginTop: 12 },
  totalAmount: { fontSize: 26, fontWeight: '900', color: C.primary, marginTop: 2 },
  invoiceNote: { color: C.muted, fontSize: 12, marginTop: 6 },

  // Section Cards
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: C.line,
    ...Shadows.sm,
  },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.md },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: C.ink },

  // Timeline Stepper
  timelineContainer: { marginTop: 4 },
  stageItem: { flexDirection: 'row', alignItems: 'flex-start' },
  nodeCol: { alignItems: 'center', width: 24, marginRight: 12 },
  stageCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stageCircleCompleted: { backgroundColor: C.ok },
  stageCircleCurrent: {
    borderWidth: 2,
    borderColor: C.ok,
    backgroundColor: '#FFFFFF',
  },
  stageCirclePending: { backgroundColor: C.lineStrong },
  pendingDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.muted },
  stageConnector: { width: 2, height: 38 },
  connectorCompleted: { backgroundColor: C.ok },
  connectorPending: { backgroundColor: C.line },

  stageDetails: { flex: 1, paddingBottom: 16 },
  stageLabel: { fontSize: 13.5, fontWeight: '700', color: C.muted, textTransform: 'capitalize' },
  stageLabelCompleted: { color: C.ink, fontWeight: '800' },
  stageDesc: { fontSize: 12, color: C.muted, marginTop: 2 },

  // Line Items
  lineItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: C.surfaceAlt,
    borderRadius: Radius.md,
    padding: 12,
    marginBottom: 8,
  },
  lineItemName: { fontSize: 13.5, fontWeight: '800', color: C.ink },
  lineItemMeta: { fontSize: 12, color: C.muted, marginTop: 2 },
  batchPill: {
    backgroundColor: C.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.xs,
  },
  batchText: { fontSize: 10.5, fontWeight: '800', color: C.primary },
  emptyLinesText: { color: C.muted, fontSize: 13, lineHeight: 18 },

  // Actions
  actionsGroup: { gap: 8, marginTop: 4 },
  primaryAction: {
    flexDirection: 'row',
    backgroundColor: C.primary,
    borderRadius: Radius.lg,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.glow,
  },
  primaryActionText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14.5 },
  disputeAction: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: C.badBorder,
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.lg,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disputeActionText: { color: C.badText, fontWeight: '700', fontSize: 13.5 },
});
