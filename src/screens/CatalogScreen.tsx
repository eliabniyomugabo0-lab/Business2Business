import React, { useCallback, useState } from 'react';
import { View, Text, FlatList, Pressable, TextInput, StyleSheet, Modal, ActivityIndicator, RefreshControl } from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { fetchProducts, Product } from '../api/client';
import { searchProductsLocal } from '../api/search';
import { unitPriceForQty, bestOffer, tierHint } from '../api/pricing';
import { useCart } from '../store/cart';
import { useFavorites, useRecent } from '../store/favorites';
import AppShell from '../components/AppShell';
import { useResponsive } from '../utils/responsive';
import BottomBar from '../components/BottomBar';
import Toast from '../components/Toast';
import { C, Radius, Shadows, Spacing } from '../theme';

const VENDORS = [
  { id: '', label: 'All Vendors' },
  { id: 'v1', label: 'AgriWholesale' },
  { id: 'v2', label: 'BulkFoods' },
];

function getCategoryIcon(cat?: string): keyof typeof Feather.glyphMap {
  switch (cat?.toLowerCase()) {
    case 'staples':
      return 'package';
    case 'oils':
      return 'droplet';
    default:
      return 'box';
  }
}

function ProductCard({ item, onAdd, isFav, onToggleFav, onView }: { item: Product; onAdd: (vendorId?: string, price?: number) => void; isFav: boolean; onToggleFav: () => void; onView: () => void }) {
  const [compareOpen, setCompareOpen] = useState(false);
  const best = bestOffer(item);
  const moq = item.moq ?? 1;
  const pack = item.packSize ?? 1;
  const hint = tierHint(item, moq);
  const offerCount = item.offers?.length ?? 0;
  const isOutOfStock = item.stock <= 0;
  const isLowStock = item.stock > 0 && item.stock <= 20;

  return (
    <View style={s.card}>
      <View style={s.cardTop}>
        <View style={s.thumb}>
          <Feather name={getCategoryIcon(item.category)} size={24} color={C.primary} />
        </View>

        <View style={s.cardHeaderInfo}>
          <Text style={s.name} numberOfLines={2} onPress={onView}>{item.name}</Text>
          <View style={s.metaRow}>
            <Text style={s.sku}>{item.sku}</Text>
            <View
              style={[
                s.stockPill,
                isOutOfStock ? s.stockOut : isLowStock ? s.stockLow : s.stockOk,
              ]}
            >
              <View
                style={[
                  s.stockDot,
                  { backgroundColor: isOutOfStock ? C.bad : isLowStock ? C.warn : C.ok },
                ]}
              />
              <Text
                style={[
                  s.stockText,
                  { color: isOutOfStock ? C.badText : isLowStock ? C.warnText : C.okText },
                ]}
              >
                {isOutOfStock ? 'Backorder only' : isLowStock ? `Low stock (${item.stock})` : `In stock (${item.stock})`}
              </Text>
            </View>
          </View>
        </View>
        <Pressable
          style={s.favBtn}
          onPress={onToggleFav}
          accessibilityLabel={isFav ? `Remove ${item.name} from favorites` : `Save ${item.name} to favorites`}
          accessibilityRole="button"
        >
          <Feather name="heart" size={17} color={isFav ? C.bad : C.textMuted} />
        </Pressable>
      </View>

      {/* B2B Specs & Tier Badge */}
      <View style={s.specsBanner}>
        <View style={s.specItem}>
          <Feather name="layers" size={13} color={C.muted} style={{ marginRight: 4 }} />
          <Text style={s.specText}>
            Packs of <Text style={{ fontWeight: '700', color: C.ink }}>{pack}</Text> {item.unit ?? 'units'}
          </Text>
        </View>
        <View style={s.specDivider} />
        <View style={s.specItem}>
          <Feather name="shield" size={13} color={C.muted} style={{ marginRight: 4 }} />
          <Text style={s.specText}>
            MOQ: <Text style={{ fontWeight: '700', color: C.ink }}>{moq}</Text>
          </Text>
        </View>
        {hint && (
          <>
            <View style={s.specDivider} />
            <View style={s.tierHighlight}>
              <Text style={s.tierHighlightText}>{hint}</Text>
            </View>
          </>
        )}
      </View>

      {/* Pricing & Add to Cart Action */}
      <View style={s.priceRow}>
        <View>
          <Text style={s.priceLabel}>Base Contract Price</Text>
          <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
            <Text style={s.price}>${unitPriceForQty(item, moq).toFixed(2)}</Text>
            <Text style={s.perUnit}> /{item.unit?.replace(/s$/, '') ?? 'unit'}</Text>
          </View>
        </View>

        <Pressable
          style={({ pressed }) => [s.addBtn, pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] }]}
          accessibilityLabel={`Add ${item.name} to cart`}
          accessibilityRole="button"
          onPress={() => onAdd()}
        >
          <Feather name="plus" size={16} color="#FFFFFF" style={{ marginRight: 4 }} />
          <Text style={s.addBtnText}>Add {moq}</Text>
        </Pressable>
      </View>

      {/* Multi-Vendor Comparison Toggle */}
      {offerCount > 1 && (
        <Pressable
          style={s.compareBar}
          onPress={() => setCompareOpen(!compareOpen)}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Ionicons name="business" size={14} color={C.primary} style={{ marginRight: 6 }} />
            <Text style={s.compareLink}>
              Compare {offerCount} suppliers • Best: ${best!.price.toFixed(2)}
            </Text>
          </View>
          <Feather name={compareOpen ? 'chevron-up' : 'chevron-down'} size={16} color={C.primary} />
        </Pressable>
      )}

      {/* Collapsible Vendor Comparison Sheet */}
      {compareOpen && item.offers && (
        <View style={s.compareBox}>
          {[...item.offers].sort((a, b) => a.price - b.price).map((o, i) => (
            <View key={o.vendorId} style={s.offerRow}>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={s.offerName}>{o.vendorName}</Text>
                  {i === 0 && (
                    <View style={s.bestTag}>
                      <Text style={s.bestTagText}>★ BEST RATE</Text>
                    </View>
                  )}
                </View>
                <View style={s.offerMetaRow}>
                  <Text style={s.offerPrice}>${o.price.toFixed(2)}/u</Text>
                  <Text style={s.offerMetaDot}>•</Text>
                  <Text style={s.offerMeta}>{o.leadTimeDays}d lead</Text>
                  <Text style={s.offerMetaDot}>•</Text>
                  <Text style={s.offerMeta}>⭐ {o.rating}</Text>
                </View>
              </View>

              <Pressable
                style={({ pressed }) => [s.pickBtn, pressed && { opacity: 0.85 }]}
                onPress={() => {
                  onAdd(o.vendorId, o.price);
                  setCompareOpen(false);
                }}
              >
                <Text style={s.pickText}>Select</Text>
              </Pressable>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

export default function CatalogScreen({ navigation }: any) {
  const { data, isLoading, isError, refetch, isRefetching } = useQuery({
    queryKey: ['products'],
    queryFn: fetchProducts,
  });
  const [q, setQ] = useState('');
  const [vendorId, setVendorId] = useState('');
  const [favOnly, setFavOnly] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [toast, setToast] = useState('');
  const add = useCart((st) => st.add);
  const cartCount = useCart((st) => st.count());
  const favIds = useFavorites((st) => st.ids);
  const toggleFav = useFavorites((st) => st.toggle);
  const recentIds = useRecent((st) => st.ids);
  const pushRecent = useRecent((st) => st.push);
  const { columns, isDesktop } = useResponsive();

  const handleAdd = useCallback((item: Product, vId?: string, price?: number) => {
    const moq = item.moq ?? 1;
    add({
      productId: item.id,
      sku: item.sku,
      name: item.name,
      qty: moq,
      unitPrice: price ?? unitPriceForQty(item, moq),
      moq: item.moq,
      packSize: item.packSize,
      unit: item.unit,
      vendorId: vId ?? item.vendorId,
    });
    setToast(`${item.name} × ${moq} added to cart`);
  }, [add]);

  const go = (route: string) => navigation.navigate(route);
  const moreItems: { icon: keyof typeof Feather.glyphMap; label: string; desc: string; route: string }[] = [
    { icon: 'bell', label: 'Notifications', desc: 'Syncs, chats and stock alerts', route: 'Notifications' },
    { icon: 'bar-chart-2', label: 'Smart Analytics', desc: 'Spend distribution & reorder predictions', route: 'Dashboard' },
    { icon: 'message-square', label: 'Messages & Support', desc: 'Direct supplier chats and buying groups', route: 'Chat' },
    { icon: 'truck', label: 'Vendor Directory', desc: 'Verified supplier SLAs and ratings', route: 'Vendors' },
    { icon: 'file-text', label: 'RFQ Quote Requests', desc: 'Volume tier price negotiations', route: 'Quote' },
    { icon: 'refresh-cw', label: 'ERP Sync Status', desc: 'Outbox queue & dual-write health', route: 'SyncStatus' },
    { icon: 'shield', label: 'Privacy & Data Rights', desc: 'GDPR consent, export & local purge', route: 'Privacy' },
    { icon: 'user', label: 'Organization Profile', desc: 'Delivery docks & buyer settings', route: 'Profile' },
  ];

  if (isLoading) {
    return (
      <View style={s.center}>
        <ActivityIndicator size="large" color={C.primary} />
        <Text style={s.loadingText}>Syncing wholesale catalog…</Text>
      </View>
    );
  }

  if (isError) {
    return (
      <View style={s.center}>
        <Feather name="alert-circle" size={36} color={C.bad} />
        <Text style={s.errorTitle}>Could not load catalog</Text>
        <Text style={s.errorSub}>Verify network connectivity or your ACL backend.</Text>
        <Pressable style={s.retryBtn} onPress={() => refetch()}>
          <Text style={s.retryText}>Retry Connection</Text>
        </Pressable>
      </View>
    );
  }

  const baseFiltered = searchProductsLocal(data ?? [], q, vendorId || undefined);
  const filteredProducts = favOnly ? baseFiltered.filter((p) => favIds.includes(p.id)) : baseFiltered;
  const recentProducts = recentIds
    .map((id) => (data ?? []).find((p) => p.id === id))
    .filter((p): p is Product => !!p)
    .slice(0, 8);

  return (
    <View style={s.container}>
      <AppShell>
      {/* Search and Filters Header */}
      <View style={s.toolbar}>
        <View style={s.searchWrap}>
          <Feather name="search" size={17} color={C.muted} style={{ marginRight: 8 }} />
          <TextInput
            style={s.search}
            placeholder="Search SKU, product, or category…"
            value={q}
            onChangeText={setQ}
            placeholderTextColor={C.textMuted}
          />
          {!!q && (
            <Pressable onPress={() => setQ('')} style={{ padding: 4 }}>
              <Feather name="x" size={16} color={C.muted} />
            </Pressable>
          )}
        </View>

        {/* Vendor Filter Chips */}
        <View style={s.chipsRow}>
          {VENDORS.map((v) => {
            const isActive = vendorId === v.id;
            return (
              <Pressable
                key={v.id || 'all'}
                style={[s.chip, isActive && s.chipActive]}
                onPress={() => setVendorId(v.id)}
              >
                <Text style={[s.chipText, isActive && s.chipTextActive]}>{v.label}</Text>
              </Pressable>
            );
          })}
          <Pressable
            style={[s.chip, favOnly && s.chipActive]}
            onPress={() => setFavOnly(!favOnly)}
            accessibilityLabel="Show favorites only"
            accessibilityRole="button"
          >
            <Text style={[s.chipText, favOnly && s.chipTextActive]}>♥ Saved ({favIds.length})</Text>
          </Pressable>
          <Pressable
            style={s.chip}
            onPress={() => go('Notifications')}
            accessibilityLabel="Open notifications"
            accessibilityRole="button"
          >
            <Text style={s.chipText}>🔔 Alerts</Text>
          </Pressable>
        </View>
      </View>

      {/* Catalog List */}
      <FlatList
        contentContainerStyle={[s.list, isDesktop && s.listDesktop]}
        data={filteredProducts}
        key={`${columns}`}
        numColumns={columns}
        columnWrapperStyle={columns > 1 ? s.rowWrap : undefined}
        keyExtractor={(i) => i.id}
        showsVerticalScrollIndicator={false}
        removeClippedSubviews
        initialNumToRender={8}
        maxToRenderPerBatch={8}
        windowSize={7}
        updateCellsBatchingPeriod={50}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => { refetch(); }} tintColor={C.primary} />}
        renderItem={({ item }) => (
          <ProductCard
            item={item}
            isFav={favIds.includes(item.id)}
            onToggleFav={() => toggleFav(item.id)}
            onView={() => pushRecent(item.id)}
            onAdd={(vId, price) => handleAdd(item, vId, price)}
          />
        )}
        ListHeaderComponent={
          recentProducts.length > 0 && !q && !favOnly ? (
            <View style={s.recentWrap}>
              <Text style={s.recentTitle}>Recently viewed</Text>
              <View style={s.recentRow}>
                {recentProducts.map((p) => (
                  <Pressable key={p.id} style={s.recentChip} onPress={() => setQ(p.sku)}>
                    <Text style={s.recentChipText}>{p.sku}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          <View style={s.emptyBox}>
            <Feather name="inbox" size={42} color={C.textMuted} />
            <Text style={s.emptyTitle}>No matching products</Text>
            <Text style={s.emptySub}>Try adjusting your search keywords or supplier filter.</Text>
            {(!!q || !!vendorId) && (
              <Pressable
                style={s.clearBtn}
                onPress={() => { setQ(''); setVendorId(''); }}
              >
                <Text style={s.clearBtnText}>Reset Filters</Text>
              </Pressable>
            )}
          </View>
        }
      />
      </AppShell>

      <Toast visible={!!toast} message={toast} onHide={() => setToast('')} />

      {/* Bottom Navigation */}
      <BottomBar active="Catalog" cartCount={cartCount} onNavigate={go} onMore={() => setMoreOpen(true)} />

      {/* Modern 'More' Actions Bottom Sheet */}
      <Modal visible={moreOpen} transparent animationType="slide" onRequestClose={() => setMoreOpen(false)}>
        <Pressable style={s.sheetBg} onPress={() => setMoreOpen(false)}>
          <Pressable style={s.sheetContent} onPress={(e) => e.stopPropagation()}>
            <View style={s.sheetHandle} />
            <Text style={s.sheetTitle}>Workspace Actions</Text>
            <Text style={s.sheetSub}>Quick navigation to administrative and order tools</Text>

            <View style={s.menuList}>
              {moreItems.map((m) => (
                <Pressable
                  key={m.route}
                  style={({ pressed }) => [s.menuRow, pressed && { backgroundColor: C.surfaceAlt }]}
                  onPress={() => { setMoreOpen(false); go(m.route); }}
                >
                  <View style={s.menuIconWrap}>
                    <Feather name={m.icon} size={18} color={C.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.menuLabel}>{m.label}</Text>
                    <Text style={s.menuDesc}>{m.desc}</Text>
                  </View>
                  <Feather name="chevron-right" size={18} color={C.textMuted} />
                </Pressable>
              ))}
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl },
  loadingText: { marginTop: 12, color: C.muted, fontWeight: '600' },
  errorTitle: { fontSize: 18, fontWeight: '800', color: C.ink, marginTop: 12 },
  errorSub: { color: C.muted, textAlign: 'center', marginTop: 4, marginBottom: 16 },
  retryBtn: { backgroundColor: C.primary, paddingHorizontal: 20, paddingVertical: 11, borderRadius: Radius.md },
  retryText: { color: '#FFFFFF', fontWeight: '700' },

  // Toolbar & Search
  toolbar: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: C.line,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.surfaceAlt,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: C.line,
  },
  search: { flex: 1, paddingVertical: 10, fontSize: 14, color: C.ink, fontWeight: '500' },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: C.lineStrong,
    backgroundColor: '#FFFFFF',
  },
  chipActive: { backgroundColor: C.dark, borderColor: C.dark },
  chipText: { fontSize: 12.5, color: C.textSecondary, fontWeight: '600' },
  chipTextActive: { color: '#FFFFFF', fontWeight: '700' },

  // Product List & Cards
  list: { padding: Spacing.md, paddingBottom: 16 },
  listDesktop: { paddingHorizontal: Spacing.lg },
  rowWrap: { gap: 12 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.xl,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: C.line,
    flex: 1,
    ...Shadows.sm,
  },
  favBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.full,
    backgroundColor: C.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: C.line,
  },
  recentWrap: { marginBottom: 10 },
  recentTitle: { fontSize: 12, fontWeight: '800', color: C.muted, letterSpacing: 0.6, marginBottom: 6 },
  recentRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  recentChip: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: C.lineStrong,
    borderRadius: Radius.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  recentChipText: { fontSize: 12, fontWeight: '700', color: C.textSecondary },
  cardTop: { flexDirection: 'row', gap: 12 },
  thumb: {
    width: 52,
    height: 52,
    borderRadius: Radius.lg,
    backgroundColor: C.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardHeaderInfo: { flex: 1, justifyContent: 'center' },
  name: { fontSize: 15.5, fontWeight: '800', color: C.ink, lineHeight: 21 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  sku: { fontSize: 12, color: C.muted, fontWeight: '600' },

  // Stock Pill
  stockPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  stockDot: { width: 6, height: 6, borderRadius: 3, marginRight: 5 },
  stockOk: { backgroundColor: C.okBg },
  stockLow: { backgroundColor: C.warnBg },
  stockOut: { backgroundColor: C.badBg },
  stockText: { fontSize: 11, fontWeight: '700' },

  // Specs Banner
  specsBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.surfaceAlt,
    borderRadius: Radius.md,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginTop: 10,
  },
  specItem: { flexDirection: 'row', alignItems: 'center' },
  specText: { fontSize: 11.5, color: C.textSecondary },
  specDivider: { width: 1, height: 12, backgroundColor: C.lineStrong, marginHorizontal: 8 },
  tierHighlight: { backgroundColor: '#FFFFFF', paddingHorizontal: 6, paddingVertical: 2, borderRadius: Radius.xs },
  tierHighlightText: { color: C.primary, fontSize: 11, fontWeight: '800' },

  // Pricing & Add Button
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: 12,
  },
  priceLabel: { fontSize: 11, color: C.muted, fontWeight: '500' },
  price: { fontSize: 20, fontWeight: '900', color: C.ink },
  perUnit: { fontSize: 12, color: C.muted, fontWeight: '500' },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.primary,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: Radius.full,
    ...Shadows.sm,
  },
  addBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13 },

  // Multi-vendor comparison
  compareBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: C.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: Radius.md,
    marginTop: 10,
  },
  compareLink: { fontSize: 12, color: C.primary, fontWeight: '700' },
  compareBox: {
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: C.lineSubtle,
    paddingTop: 8,
    gap: 6,
  },
  offerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: C.surfaceAlt,
    borderRadius: Radius.md,
    padding: 10,
  },
  offerName: { fontWeight: '700', color: C.ink, fontSize: 13 },
  bestTag: {
    backgroundColor: C.okBg,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.xs,
  },
  bestTagText: { color: C.okText, fontSize: 10, fontWeight: '800' },
  offerMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 3 },
  offerPrice: { fontWeight: '800', color: C.ink, fontSize: 12 },
  offerMetaDot: { color: C.textMuted },
  offerMeta: { color: C.muted, fontSize: 11.5 },
  pickBtn: {
    backgroundColor: C.dark,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.full,
  },
  pickText: { color: '#FFFFFF', fontWeight: '700', fontSize: 11.5 },

  // Empty State
  emptyBox: { alignItems: 'center', paddingVertical: 48, paddingHorizontal: 24 },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: C.ink, marginTop: 12 },
  emptySub: { color: C.muted, fontSize: 13, textAlign: 'center', marginTop: 4 },
  clearBtn: {
    marginTop: 14,
    borderWidth: 1,
    borderColor: C.primary,
    borderRadius: Radius.full,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  clearBtnText: { color: C.primary, fontWeight: '700', fontSize: 13 },

  // More Bottom Sheet
  sheetBg: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.5)', justifyContent: 'flex-end' },
  sheetContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: Radius.xxl,
    borderTopRightRadius: Radius.xxl,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xxl,
    ...Shadows.lg,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: C.lineStrong,
    alignSelf: 'center',
    marginBottom: Spacing.md,
  },
  sheetTitle: { fontSize: 18, fontWeight: '900', color: C.ink },
  sheetSub: { color: C.muted, fontSize: 12.5, marginTop: 2, marginBottom: Spacing.md },
  menuList: { gap: 4 },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
    paddingHorizontal: 8,
    borderRadius: Radius.md,
  },
  menuIconWrap: {
    width: 36,
    height: 36,
    borderRadius: Radius.md,
    backgroundColor: C.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuLabel: { fontSize: 14, fontWeight: '700', color: C.ink },
  menuDesc: { fontSize: 11.5, color: C.muted, marginTop: 1 },
});
