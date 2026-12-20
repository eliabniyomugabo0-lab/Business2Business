import React from 'react';
import { View, Text, FlatList, StyleSheet, Pressable, ActivityIndicator, RefreshControl } from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { api, fetchProducts } from '../api/client';
import { useCart } from '../store/cart';
import BottomBar from '../components/BottomBar';
import { C, Radius, Shadows, Spacing } from '../theme';

type Vendor = { id: string; name: string; sla: string; rating?: number; onTime?: number; orders?: number };

async function fetchVendors(): Promise<Vendor[]> {
  try {
    const { data } = await api.get('/vendors');
    return data;
  } catch {
    if (__DEV__) {
      const products = await fetchProducts().catch(() => []);
      const map = new Map<string, Vendor & { offers: number }>();
      for (const p of products as any[]) {
        for (const o of p.offers ?? []) {
          const v = map.get(o.vendorId) ?? {
            id: o.vendorId,
            name: o.vendorName,
            sla: `${o.leadTimeDays}d avg lead`,
            rating: o.rating,
            onTime: 90 + Math.floor(o.rating * 2),
            orders: 0,
            offers: 0,
          };
          v.orders = (v.orders ?? 0) + 1;
          (v as any).offers = ((v as any).offers ?? 0) + 1;
          if (o.rating > (v.rating ?? 0)) v.rating = o.rating;
          map.set(o.vendorId, v as any);
        }
      }
      return [...map.values()];
    }
    throw new Error('unreachable');
  }
}

export default function VendorsScreen({ navigation }: any) {
  const { data, isLoading, isError, refetch, isRefetching } = useQuery({ queryKey: ['vendors'], queryFn: fetchVendors });
  const cartCount = useCart((st) => st.count());
  const go = (r: string) => navigation.navigate(r);

  if (isLoading) {
    return (
      <View style={s.container}>
        <View style={s.headerBar}>
          <Text style={s.title}>Verified Supplier Directory</Text>
          <Text style={s.sub}>Direct contracted distributors, SLAs, and performance metrics</Text>
        </View>
        <View style={s.centerBox}>
          <ActivityIndicator size="large" color={C.primary} />
          <Text style={s.centerText}>Loading verified suppliers…</Text>
        </View>
        <BottomBar active="More" cartCount={cartCount} onNavigate={go} onMore={() => go('Profile')} />
      </View>
    );
  }

  if (isError) {
    return (
      <View style={s.container}>
        <View style={s.headerBar}>
          <Text style={s.title}>Verified Supplier Directory</Text>
          <Text style={s.sub}>Direct contracted distributors, SLAs, and performance metrics</Text>
        </View>
        <View style={s.centerBox}>
          <Feather name="alert-circle" size={36} color={C.bad} />
          <Text style={s.emptyTitle}>Could not load suppliers</Text>
          <Pressable style={s.retryBtn} onPress={() => refetch()}>
            <Text style={s.retryText}>Retry</Text>
          </Pressable>
        </View>
        <BottomBar active="More" cartCount={cartCount} onNavigate={go} onMore={() => go('Profile')} />
      </View>
    );
  }

  return (
    <View style={s.container}>
      <View style={s.headerBar}>
        <Text style={s.title}>Verified Supplier Directory</Text>
        <Text style={s.sub}>Direct contracted distributors, SLAs, and performance metrics</Text>
      </View>

      <FlatList
        contentContainerStyle={s.list}
        data={data ?? []}
        keyExtractor={(v) => v.id}
        showsVerticalScrollIndicator={false}
        removeClippedSubviews
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={7}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => { refetch(); }} tintColor={C.primary} />}
        renderItem={({ item }) => (
          <View style={s.card}>
            <View style={s.cardHeader}>
              <View style={s.vendorIconWrap}>
                <Feather name="truck" size={20} color={C.primary} />
              </View>

              <View style={{ flex: 1, marginLeft: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={s.name}>{item.name}</Text>
                  <View style={s.verifiedBadge}>
                    <Feather name="check" size={10} color={C.okText} />
                    <Text style={s.verifiedText}>VERIFIED</Text>
                  </View>
                </View>
                <Text style={s.slaText}>{item.sla}</Text>
              </View>

              {!!item.rating && (
                <View style={s.ratingBadge}>
                  <Ionicons name="star" size={13} color="#F59E0B" style={{ marginRight: 3 }} />
                  <Text style={s.ratingText}>{item.rating.toFixed(1)}</Text>
                </View>
              )}
            </View>

            {/* Performance Chips */}
            <View style={s.metricsRow}>
              {item.onTime && (
                <View style={s.metricPill}>
                  <Feather name="clock" size={12} color={C.muted} style={{ marginRight: 4 }} />
                  <Text style={s.metricText}>{item.onTime}% On-Time Delivery</Text>
                </View>
              )}
              {item.orders && (
                <View style={s.metricPill}>
                  <Feather name="box" size={12} color={C.muted} style={{ marginRight: 4 }} />
                  <Text style={s.metricText}>{item.orders} Listed SKUs</Text>
                </View>
              )}
            </View>

            {/* Actions */}
            <Pressable
              style={({ pressed }) => [s.chatBtn, pressed && { opacity: 0.9 }]}
              onPress={() =>
                navigation.navigate('Chat', {
                  threadId: `vendor-${item.id}`,
                  title: item.name,
                })
              }
            >
              <Feather name="message-square" size={15} color={C.primary} style={{ marginRight: 6 }} />
              <Text style={s.chatBtnText}>Open Supplier Channel</Text>
              <Feather name="chevron-right" size={16} color={C.primary} style={{ marginLeft: 'auto' }} />
            </Pressable>
          </View>
        )}
        ListEmptyComponent={
          <View style={s.emptyBox}>
            <Feather name="users" size={38} color={C.textMuted} />
            <Text style={s.emptyTitle}>No contracted suppliers registered</Text>
            <Text style={s.emptySub}>Suppliers synchronized via your ERP connectors will appear here.</Text>
          </View>
        }
      />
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

  list: { padding: Spacing.md, paddingBottom: 24 },

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: C.line,
    ...Shadows.sm,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center' },
  vendorIconWrap: {
    width: 44,
    height: 44,
    borderRadius: Radius.lg,
    backgroundColor: C.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontWeight: '900', color: C.ink, fontSize: 15.5 },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.okBg,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.xs,
    gap: 3,
  },
  verifiedText: { fontSize: 9.5, fontWeight: '800', color: C.okText, letterSpacing: 0.5 },
  slaText: { color: C.muted, fontSize: 12, marginTop: 2 },

  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.surfaceAlt,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  ratingText: { fontWeight: '800', color: C.ink, fontSize: 12 },

  metricsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: C.lineSubtle,
  },
  metricPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.surfaceAlt,
    borderRadius: Radius.full,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  metricText: { color: C.textSecondary, fontSize: 11.5, fontWeight: '600' },

  chatBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.primarySoft,
    borderRadius: Radius.md,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginTop: 12,
  },
  chatBtnText: { color: C.primary, fontWeight: '800', fontSize: 13 },

  emptyBox: { alignItems: 'center', paddingVertical: 60, paddingHorizontal: 24 },
  emptyTitle: { fontSize: 17, fontWeight: '800', color: C.ink, marginTop: 12 },
  emptySub: { color: C.muted, fontSize: 13, textAlign: 'center', marginTop: 4 },
  centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl },
  centerText: { marginTop: 12, color: C.muted, fontWeight: '600' },
  retryBtn: { backgroundColor: C.primary, paddingHorizontal: 20, paddingVertical: 11, borderRadius: Radius.md, marginTop: 14 },
  retryText: { color: '#FFFFFF', fontWeight: '700' },
});
