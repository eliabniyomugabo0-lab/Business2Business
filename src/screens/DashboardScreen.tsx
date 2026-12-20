import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet, ScrollView, RefreshControl, ActivityIndicator } from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { getInsights } from '../api/insights';
import { useCart } from '../store/cart';
import BottomBar from '../components/BottomBar';
import Toast from '../components/Toast';
import { C, Radius, Shadows, Spacing } from '../theme';

export default function DashboardScreen({ navigation }: any) {
  const { data, isLoading, isError, refetch, isRefetching } = useQuery({ queryKey: ['insights'], queryFn: getInsights });
  const add = useCart((s) => s.add);
  const cartCount = useCart((st) => st.count());
  const [toast, setToast] = useState('');
  const go = (r: string) => navigation.navigate(r);

  const totalSpend = (data?.spendByVendor ?? []).reduce((acc, v) => acc + v.total, 0);

  if (isLoading) {
    return (
      <View style={s.page}>
        <View style={s.loadingBox}>
          <ActivityIndicator size="large" color={C.primary} />
          <Text style={s.loadingText}>Computing spend intelligence…</Text>
        </View>
        <BottomBar active="More" cartCount={cartCount} onNavigate={go} onMore={() => go('Profile')} />
      </View>
    );
  }

  if (isError) {
    return (
      <View style={s.page}>
        <View style={s.loadingBox}>
          <Feather name="alert-circle" size={36} color={C.bad} />
          <Text style={s.errorTitle}>Insights unavailable</Text>
          <Text style={s.mutedText}>Pull to retry once connectivity returns.</Text>
          <Pressable style={s.retryBtn} onPress={() => refetch()}>
            <Text style={s.retryText}>Retry</Text>
          </Pressable>
        </View>
        <BottomBar active="More" cartCount={cartCount} onNavigate={go} onMore={() => go('Profile')} />
      </View>
    );
  }

  return (
    <View style={s.page}>
      <ScrollView
        contentContainerStyle={s.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => { refetch(); }} tintColor={C.primary} />}
      >
        {/* Header Title */}
        <View style={s.header}>
          <Text style={s.title}>Procurement Intelligence</Text>
          <Text style={s.sub}>Automated spend analytics, replenishment AI, and stock alerts</Text>
        </View>

        {/* Executive KPI Cards */}
        <View style={s.kpiRow}>
          <View style={s.kpiCard}>
            <View style={s.kpiIconWrap}>
              <Feather name="dollar-sign" size={17} color={C.primary} />
            </View>
            <Text style={s.kpiNumber}>${totalSpend.toFixed(0)}</Text>
            <Text style={s.kpiLabel}>Total Spend</Text>
          </View>

          <View style={s.kpiCard}>
            <View style={[s.kpiIconWrap, { backgroundColor: C.okBg }]}>
              <Feather name="truck" size={17} color={C.okText} />
            </View>
            <Text style={s.kpiNumber}>{data?.spendByVendor?.length ?? 0}</Text>
            <Text style={s.kpiLabel}>Active Vendors</Text>
          </View>

          <View style={s.kpiCard}>
            <View style={[s.kpiIconWrap, { backgroundColor: C.warnBg }]}>
              <Feather name="alert-triangle" size={17} color={C.warnText} />
            </View>
            <Text style={s.kpiNumber}>{data?.alerts?.length ?? 0}</Text>
            <Text style={s.kpiLabel}>Stock Alerts</Text>
          </View>
        </View>

        {/* Spend by Vendor with Progress Bars */}
        <View style={s.sectionCard}>
          <View style={s.sectionHeader}>
            <Feather name="pie-chart" size={16} color={C.primary} style={{ marginRight: 8 }} />
            <Text style={s.sectionTitle}>Vendor Spend Allocation</Text>
          </View>

          {(data?.spendByVendor ?? []).map((v) => {
            const pct = totalSpend > 0 ? (v.total / totalSpend) * 100 : 0;
            return (
              <View key={v.vendor} style={s.vendorBarItem}>
                <View style={s.vendorBarInfo}>
                  <Text style={s.vendorBarName}>{v.vendor}</Text>
                  <Text style={s.vendorBarAmount}>${v.total.toFixed(2)} ({pct.toFixed(0)}%)</Text>
                </View>
                <View style={s.barTrack}>
                  <View style={[s.barFill, { width: `${pct}%` }]} />
                </View>
              </View>
            );
          })}
          {!data?.spendByVendor?.length && (
            <Text style={s.mutedText}>No spend transactions recorded yet.</Text>
          )}
        </View>

        {/* Predicted Reorders */}
        <View style={s.sectionCard}>
          <View style={s.sectionHeader}>
            <Feather name="refresh-cw" size={16} color={C.primary} style={{ marginRight: 8 }} />
            <Text style={s.sectionTitle}>Replenishment Forecast</Text>
          </View>

          {(data?.predictions ?? []).map((p) => (
            <View key={p.productId} style={s.predictionItem}>
              <View style={{ flex: 1 }}>
                <Text style={s.predictionName}>{p.name}</Text>
                <View style={s.predictionMetaRow}>
                  <Text style={s.predictionSku}>{p.sku}</Text>
                  <Text style={s.metaDot}>•</Text>
                  <Text style={s.predictionReason}>{p.reason}</Text>
                </View>
                <Text style={s.predictionQty}>
                  Suggested: <Text style={{ fontWeight: '800', color: C.ink }}>{p.suggestedQty} units</Text> @ ${p.unitPrice.toFixed(2)}/u
                </Text>
              </View>

              <Pressable
                style={({ pressed }) => [s.addReorderBtn, pressed && { opacity: 0.85 }]}
                accessibilityLabel={`Add reorder ${p.name}`}
                accessibilityRole="button"
                onPress={() => {
                  add({
                    productId: p.productId,
                    sku: p.sku,
                    name: p.name,
                    qty: p.suggestedQty,
                    unitPrice: p.unitPrice,
                  });
                  setToast(`${p.name} × ${p.suggestedQty} added`);
                }}
              >
                <Feather name="plus" size={14} color="#FFFFFF" style={{ marginRight: 4 }} />
                <Text style={s.addReorderText}>Add</Text>
              </Pressable>
            </View>
          ))}
          {!data?.predictions?.length && (
            <Text style={s.mutedText}>Inventory velocity is balanced. No reorders needed.</Text>
          )}
        </View>

        {/* Inventory Stock Alerts */}
        <View style={s.sectionCard}>
          <View style={s.sectionHeader}>
            <Feather name="bell" size={16} color={C.warn} style={{ marginRight: 8 }} />
            <Text style={s.sectionTitle}>Inventory Stock Alerts</Text>
          </View>

          {(data?.alerts ?? []).map((a) => (
            <View key={a} style={s.alertPill}>
              <Feather name="alert-circle" size={15} color={C.warn} style={{ marginRight: 8 }} />
              <Text style={s.alertText}>{a}</Text>
            </View>
          ))}
          {!data?.alerts?.length && (
            <View style={s.healthyStockBox}>
              <Feather name="check-circle" size={16} color={C.ok} style={{ marginRight: 6 }} />
              <Text style={s.healthyStockText}>All warehouse items stocked above safety MOQ.</Text>
            </View>
          )}
        </View>
      </ScrollView>

      <Toast visible={!!toast} message={toast} onHide={() => setToast('')} />
      <BottomBar active="More" cartCount={cartCount} onNavigate={go} onMore={() => go('Profile')} />
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.bg },
  content: { padding: Spacing.md, paddingBottom: 24 },

  header: {
    paddingHorizontal: 4,
    paddingTop: 4,
    marginBottom: Spacing.md,
  },
  title: { fontSize: 20, fontWeight: '900', color: C.ink },
  sub: { color: C.muted, fontSize: 12.5, marginTop: 2 },

  // KPI Row
  kpiRow: { flexDirection: 'row', gap: 10, marginBottom: Spacing.md },
  kpiCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.lg,
    padding: 12,
    borderWidth: 1,
    borderColor: C.line,
    ...Shadows.sm,
  },
  kpiIconWrap: {
    width: 32,
    height: 32,
    borderRadius: Radius.md,
    backgroundColor: C.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  kpiNumber: { fontSize: 18, fontWeight: '900', color: C.ink },
  kpiLabel: { fontSize: 11, color: C.muted, fontWeight: '600', marginTop: 1 },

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
  sectionTitle: { fontSize: 15.5, fontWeight: '800', color: C.ink },

  // Vendor Progress Bar
  vendorBarItem: { marginBottom: 12 },
  vendorBarInfo: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  vendorBarName: { fontSize: 13, fontWeight: '700', color: C.ink },
  vendorBarAmount: { fontSize: 12, fontWeight: '600', color: C.muted },
  barTrack: { height: 7, borderRadius: 4, backgroundColor: C.surfaceAlt, overflow: 'hidden' },
  barFill: { height: '100%', backgroundColor: C.primary, borderRadius: 4 },

  // Reorder Item
  predictionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.surfaceAlt,
    borderRadius: Radius.md,
    padding: 12,
    marginBottom: 8,
  },
  predictionName: { fontSize: 13.5, fontWeight: '800', color: C.ink },
  predictionMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  predictionSku: { fontSize: 11.5, color: C.muted, fontWeight: '600' },
  metaDot: { color: C.textMuted },
  predictionReason: { fontSize: 11.5, color: C.warnText, fontWeight: '600' },
  predictionQty: { fontSize: 12, color: C.muted, marginTop: 4 },
  addReorderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.full,
  },
  addReorderText: { color: '#FFFFFF', fontWeight: '800', fontSize: 12 },

  // Stock Alerts
  alertPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.warnBg,
    borderRadius: Radius.md,
    padding: 10,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: C.warnBorder,
  },
  alertText: { color: C.warnText, fontSize: 12, fontWeight: '600', flex: 1 },
  healthyStockBox: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6 },
  healthyStockText: { color: C.okText, fontSize: 12.5, fontWeight: '600' },

  mutedText: { color: C.muted, fontSize: 12.5 },
  loadingBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl },
  loadingText: { marginTop: 12, color: C.muted, fontWeight: '600' },
  errorTitle: { fontSize: 17, fontWeight: '800', color: C.ink, marginTop: 12 },
  retryBtn: { backgroundColor: C.primary, paddingHorizontal: 20, paddingVertical: 11, borderRadius: Radius.md, marginTop: 14 },
  retryText: { color: '#FFFFFF', fontWeight: '700' },
});
