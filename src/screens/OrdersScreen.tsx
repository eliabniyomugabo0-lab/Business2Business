import React from 'react';
import { View, Text, FlatList, Pressable, StyleSheet, ActivityIndicator, RefreshControl } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { fetchOrders, fetchProducts } from '../api/client';
import { useCart } from '../store/cart';
import { unitPriceForQty } from '../api/pricing';
import BottomBar from '../components/BottomBar';
import Toast from '../components/Toast';
import { C, Radius, Shadows, Spacing } from '../theme';

const ORDER_STAGES = ['placed', 'confirmed', 'shipped', 'delivered'];

function getStatusBadgeStyle(status: string) {
  const s = status.toLowerCase();
  if (s.includes('delivered')) {
    return { bg: C.okBg, text: C.okText, border: C.okBorder };
  }
  if (s.includes('shipped')) {
    return { bg: C.infoBg, text: C.infoText, border: C.infoBorder };
  }
  if (s.includes('confirmed')) {
    return { bg: C.purpleBg, text: C.purpleText, border: C.purpleBorder };
  }
  return { bg: C.warnBg, text: C.warnText, border: C.warnBorder };
}

export default function OrdersScreen({ navigation }: any) {
  const { data, isLoading, isError, refetch, isRefetching } = useQuery({ queryKey: ['orders'], queryFn: fetchOrders });
  const add = useCart((s) => s.add);
  const cartCount = useCart((st) => st.count());
  const [toast, setToast] = React.useState('');
  const go = (r: string) => navigation.navigate(r);

  const reorder = async (order: any) => {
    let catalog: any[] = [];
    try {
      catalog = await fetchProducts();
    } catch {
      catalog = [];
    }
    let added = 0;
    for (const line of order.items ?? []) {
      const p = catalog.find((c) => c.id === line.productId);
      if (!p) continue;
      add({
        productId: p.id,
        sku: p.sku,
        name: p.name,
        qty: line.qty,
        unitPrice: unitPriceForQty(p, line.qty),
        moq: p.moq,
        packSize: p.packSize,
        unit: p.unit,
        vendorId: p.vendorId,
      });
      added++;
    }
    if (!added) {
      setToast('No catalog lines matched — items may be delisted');
      return;
    }
    navigation.navigate('Cart');
  };

  return (
    <View style={s.container}>
      {/* Header */}
      <View style={s.headerBar}>
        <Text style={s.title}>Order History & ERP Sync</Text>
        <Text style={s.sub}>Real-time dispatch tracking, invoices, and reorders</Text>
      </View>

      {isLoading ? (
        <View style={s.centerBox}>
          <ActivityIndicator size="large" color={C.primary} />
          <Text style={s.centerText}>Syncing order ledger…</Text>
        </View>
      ) : isError ? (
        <View style={s.centerBox}>
          <Feather name="alert-circle" size={36} color={C.bad} />
          <Text style={s.emptyTitle}>Could not load orders</Text>
          <Text style={s.emptySub}>Check connectivity, then retry.</Text>
          <Pressable style={s.retryBtn} onPress={() => refetch()}>
            <Text style={s.retryText}>Retry</Text>
          </Pressable>
        </View>
      ) : (
      <FlatList
        contentContainerStyle={s.list}
        data={(data as any[]) ?? []}
        keyExtractor={(o: any) => String(o.id)}
        showsVerticalScrollIndicator={false}
        removeClippedSubviews
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={7}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => { refetch(); }} tintColor={C.primary} />}
        renderItem={({ item }: any) => {
          const badgeStyle = getStatusBadgeStyle(item.status ?? 'placed');
          return (
            <View style={s.card}>
              <View style={s.head}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={s.poIconWrap}>
                    <Feather name="file-text" size={15} color={C.primary} />
                  </View>
                  <Text style={s.id}>PO {item.id}</Text>
                </View>

                <View
                  style={[
                    s.statusPill,
                    { backgroundColor: badgeStyle.bg, borderColor: badgeStyle.border },
                  ]}
                >
                  <Text style={[s.statusT, { color: badgeStyle.text }]}>{item.status}</Text>
                </View>
              </View>

              <View style={s.detailsRow}>
                <View style={{ flex: 1 }}>
                  <Text style={s.vendor}>{item.vendor ?? 'Supplier Direct'}</Text>
                  <Text style={s.total}>${Number(item.total).toFixed(2)}</Text>
                </View>
              </View>

              {/* Progress Timeline Tracker — only reached stages are marked. */}
              {!!item.timeline && (
                <View style={s.timelineContainer}>
                  {ORDER_STAGES.map((stage) => {
                    const reached = (item.timeline as string[]).some((t) =>
                      t.toLowerCase().startsWith(stage),
                    );
                    return (
                      <View key={stage} style={s.timelineStage}>
                        <View style={[s.stageCircle, reached ? s.stageCircleActive : s.stageCirclePending]}>
                          {reached ? (
                            <Feather name="check" size={10} color="#FFFFFF" />
                          ) : (
                            <View style={s.pendingDot} />
                          )}
                        </View>
                        <Text style={[s.stageText, reached && s.stageTextActive]}>{stage}</Text>
                      </View>
                    );
                  })}
                </View>
              )}

              {/* Action Buttons */}
              <View style={s.actions}>
                <Pressable
                  style={({ pressed }) => [s.reorderBtn, pressed && { opacity: 0.85 }]}
                  onPress={() => reorder(item)}
                >
                  <Feather name="rotate-cw" size={13} color="#FFFFFF" style={{ marginRight: 5 }} />
                  <Text style={s.reorderText}>Reorder Exact</Text>
                </Pressable>

                <Pressable
                  style={s.detailBtn}
                  onPress={() => navigation.navigate('OrderDetail', { orderId: item.id })}
                >
                  <Text style={s.detailText}>Tracking & Invoice</Text>
                  <Feather name="chevron-right" size={16} color={C.primary} />
                </Pressable>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={s.emptyBox}>
            <Feather name="inbox" size={40} color={C.textMuted} />
            <Text style={s.emptyTitle}>No orders placed yet</Text>
            <Text style={s.emptySub}>Approved orders and dual-write ERP history will display here.</Text>
          </View>
        }
      />
      )}

      <Toast visible={!!toast} message={toast} onHide={() => setToast('')} />

      <BottomBar active="Orders" cartCount={cartCount} onNavigate={go} onMore={() => go('Profile')} />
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

  list: { padding: Spacing.md, paddingBottom: 24 },

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: C.line,
    ...Shadows.sm,
  },
  head: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  poIconWrap: {
    width: 28,
    height: 28,
    borderRadius: Radius.sm,
    backgroundColor: C.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  id: { fontWeight: '800', color: C.ink, fontSize: 14.5 },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  statusT: { fontSize: 11.5, fontWeight: '700', textTransform: 'capitalize' },

  detailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: 4,
  },
  vendor: { color: C.textSecondary, fontSize: 13, fontWeight: '600' },
  total: { fontSize: 18, fontWeight: '900', color: C.ink, marginTop: 2 },

  timelineContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: C.lineSubtle,
  },
  timelineStage: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  stageCircle: {
    width: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stageCircleActive: { backgroundColor: C.ok },
  stageCirclePending: { backgroundColor: C.line, borderWidth: 1, borderColor: C.lineStrong },
  pendingDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: C.textMuted },
  stageText: { fontSize: 11, color: C.muted, textTransform: 'capitalize' },
  stageTextActive: { color: C.ink, fontWeight: '700' },

  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: C.lineSubtle,
  },
  reorderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.dark,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.full,
  },
  reorderText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12.5 },
  detailBtn: { flexDirection: 'row', alignItems: 'center' },
  detailText: { color: C.primary, fontWeight: '700', fontSize: 13, marginRight: 2 },

  emptyBox: { alignItems: 'center', paddingVertical: 60, paddingHorizontal: 24 },
  emptyTitle: { fontSize: 17, fontWeight: '800', color: C.ink, marginTop: 12 },
  emptySub: { color: C.muted, fontSize: 13, textAlign: 'center', marginTop: 4 },
  centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl },
  centerText: { marginTop: 12, color: C.muted, fontWeight: '600' },
  retryBtn: { backgroundColor: C.primary, paddingHorizontal: 20, paddingVertical: 11, borderRadius: Radius.md, marginTop: 14 },
  retryText: { color: '#FFFFFF', fontWeight: '700' },
});
