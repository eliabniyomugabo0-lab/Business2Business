import React from 'react';
import { View, Text, FlatList, Pressable, StyleSheet } from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useCart } from '../store/cart';
import BottomBar from '../components/BottomBar';
import { C, Radius, Shadows, Spacing } from '../theme';

export default function CartScreen({ navigation }: any) {
  const { items, remove, clear, setQty, total } = useCart();
  const cartCount = useCart((st) => st.count());
  const go = (r: string) => navigation.navigate(r);

  const stepOf = (pack?: number) => pack ?? 1;

  return (
    <View style={s.container}>
      {/* Header bar with count */}
      <View style={s.headerBar}>
        <View>
          <Text style={s.title}>Procurement Cart</Text>
          <Text style={s.sub}>{items.length} line items • Wholesale MOQ rules applied</Text>
        </View>
        {items.length > 0 && (
          <Pressable onPress={clear} style={s.clearHeaderBtn}>
            <Feather name="trash-2" size={14} color={C.bad} style={{ marginRight: 4 }} />
            <Text style={s.clearHeaderText}>Clear</Text>
          </Pressable>
        )}
      </View>

      {/* Cart items list */}
      <FlatList
        contentContainerStyle={s.list}
        data={items}
        keyExtractor={(i) => i.productId + (i.vendorId ?? '')}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => {
          const pack = stepOf(item.packSize);
          const belowMoq = (item.moq ?? 1) > item.qty;
          const offPack = item.qty % pack !== 0;

          return (
            <View style={s.card}>
              <View style={s.cardHeader}>
                <View style={{ flex: 1, paddingRight: 8 }}>
                  <Text style={s.name} numberOfLines={2}>{item.name}</Text>
                  <View style={s.metaRow}>
                    <Text style={s.sku}>{item.sku}</Text>
                    {item.vendorId && (
                      <View style={s.vendorBadge}>
                        <Text style={s.vendorBadgeText}>{item.vendorId}</Text>
                      </View>
                    )}
                  </View>
                </View>

                <Pressable
                  style={s.removeBtn}
                  accessibilityLabel={`Remove ${item.name}`}
                  accessibilityRole="button"
                  onPress={() => remove(item.productId, item.vendorId)}
                >
                  <Feather name="x" size={18} color={C.muted} />
                </Pressable>
              </View>

              {/* Warnings for MOQ or Pack violations */}
              {(belowMoq || offPack) && (
                <View style={s.warnBanner}>
                  <Feather name="alert-triangle" size={14} color={C.warn} style={{ marginRight: 6 }} />
                  <Text style={s.warnText}>
                    {belowMoq ? `Minimum order is ${item.moq} ${item.unit ?? 'units'}. ` : ''}
                    {offPack ? `Must be ordered in multiples of ${pack}.` : ''}
                  </Text>
                </View>
              )}

              {/* Stepper and Price Row */}
              <View style={s.actionRow}>
                <View style={s.stepper}>
                  <Pressable
                    style={({ pressed }) => [s.stepBtn, pressed && { backgroundColor: C.line }]}
                    accessibilityLabel={`Decrease ${item.name}`}
                    accessibilityRole="button"
                    onPress={() => setQty(item.productId, item.qty - pack, undefined, item.vendorId)}
                  >
                    <Feather name="minus" size={14} color={C.ink} />
                  </Pressable>
                  <View style={s.qtyDisplay}>
                    <Text style={s.qtyNumber}>{item.qty}</Text>
                    <Text style={s.qtyUnit}>{item.unit ?? 'units'}</Text>
                  </View>
                  <Pressable
                    style={({ pressed }) => [s.stepBtn, pressed && { backgroundColor: C.line }]}
                    accessibilityLabel={`Increase ${item.name}`}
                    accessibilityRole="button"
                    onPress={() => setQty(item.productId, item.qty + pack, undefined, item.vendorId)}
                  >
                    <Feather name="plus" size={14} color={C.ink} />
                  </Pressable>
                </View>

                <View style={s.priceBox}>
                  <Text style={s.unitRate}>${item.unitPrice.toFixed(2)}/u</Text>
                  <Text style={s.lineTotal}>${(item.unitPrice * item.qty).toFixed(2)}</Text>
                </View>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={s.emptyBox}>
            <View style={s.emptyIconCircle}>
              <Feather name="shopping-cart" size={36} color={C.muted} />
            </View>
            <Text style={s.emptyTitle}>Your cart is currently empty</Text>
            <Text style={s.emptySub}>
              Browse contracted catalogs and add volume packs directly from verified distributors.
            </Text>
            <Pressable
              style={s.browseBtn}
              onPress={() => navigation.navigate('Catalog')}
            >
              <Text style={s.browseBtnText}>Explore Wholesale Catalog</Text>
              <Feather name="arrow-right" size={16} color="#FFFFFF" style={{ marginLeft: 6 }} />
            </Pressable>
          </View>
        }
      />

      {/* Sticky Bottom Checkout Dock */}
      {items.length > 0 && (
        <View style={s.dock}>
          <View style={s.summaryRow}>
            <View>
              <Text style={s.subtotalLabel}>Estimated Total</Text>
              <Text style={s.subtotalNote}>Taxes & delivery calculated next</Text>
            </View>
            <Text style={s.dockTotal}>${total().toFixed(2)}</Text>
          </View>

          <View style={s.dockButtons}>
            <Pressable
              style={({ pressed }) => [s.checkoutBtn, pressed && { opacity: 0.9 }]}
              onPress={() => navigation.navigate('Checkout')}
            >
              <Text style={s.checkoutBtnText}>Proceed to Checkout</Text>
              <Feather name="arrow-right" size={18} color="#FFFFFF" style={{ marginLeft: 6 }} />
            </Pressable>

            <Pressable
              style={({ pressed }) => [s.quoteBtn, pressed && { backgroundColor: C.surfaceAlt }]}
              onPress={() => navigation.navigate('Quote')}
            >
              <Feather name="file-text" size={15} color={C.ink} style={{ marginRight: 6 }} />
              <Text style={s.quoteBtnText}>Lock as Quote</Text>
            </Pressable>
          </View>
        </View>
      )}

      <BottomBar active="Cart" cartCount={cartCount} onNavigate={go} onMore={() => go('Profile')} />
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },

  headerBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: C.line,
  },
  title: { fontSize: 20, fontWeight: '900', color: C.ink },
  sub: { color: C.muted, fontSize: 12.5, marginTop: 2 },
  clearHeaderBtn: { flexDirection: 'row', alignItems: 'center', padding: 6 },
  clearHeaderText: { color: C.bad, fontWeight: '700', fontSize: 13 },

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
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  name: { fontSize: 15, fontWeight: '800', color: C.ink, lineHeight: 20 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  sku: { color: C.muted, fontSize: 12, fontWeight: '500' },
  vendorBadge: {
    backgroundColor: C.surfaceAlt,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.xs,
  },
  vendorBadgeText: { color: C.textSecondary, fontSize: 11, fontWeight: '600' },
  removeBtn: { padding: 4 },

  warnBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.warnBg,
    borderRadius: Radius.md,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginTop: 10,
    borderWidth: 1,
    borderColor: C.warnBorder,
  },
  warnText: { color: C.warnText, fontSize: 12, fontWeight: '600', flex: 1 },

  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: C.lineSubtle,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.surfaceAlt,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: C.line,
    padding: 3,
  },
  stepBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.sm,
    backgroundColor: '#FFFFFF',
  },
  qtyDisplay: {
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  qtyNumber: { fontWeight: '900', color: C.ink, fontSize: 14 },
  qtyUnit: { fontSize: 10, color: C.muted, fontWeight: '500' },

  priceBox: { alignItems: 'flex-end' },
  unitRate: { fontSize: 11, color: C.muted, fontWeight: '500' },
  lineTotal: { fontSize: 17, fontWeight: '900', color: C.ink },

  // Empty State
  emptyBox: { alignItems: 'center', paddingVertical: 60, paddingHorizontal: 24 },
  emptyIconCircle: {
    width: 72,
    height: 72,
    borderRadius: Radius.full,
    backgroundColor: C.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  emptyTitle: { fontSize: 18, fontWeight: '900', color: C.ink },
  emptySub: { color: C.muted, fontSize: 13, textAlign: 'center', marginTop: 6, lineHeight: 19, maxWidth: 300 },
  browseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.primary,
    paddingHorizontal: 20,
    paddingVertical: 13,
    borderRadius: Radius.md,
    marginTop: 20,
    ...Shadows.glow,
  },
  browseBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },

  // Sticky Dock
  dock: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: C.line,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.md,
    ...Shadows.lg,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  subtotalLabel: { fontSize: 14, fontWeight: '800', color: C.ink },
  subtotalNote: { fontSize: 11, color: C.muted, marginTop: 1 },
  dockTotal: { fontSize: 22, fontWeight: '900', color: C.ink },

  dockButtons: { gap: 8 },
  checkoutBtn: {
    flexDirection: 'row',
    backgroundColor: C.primary,
    borderRadius: Radius.md,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.glow,
  },
  checkoutBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 15 },
  quoteBtn: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: C.lineStrong,
    borderRadius: Radius.md,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  quoteBtnText: { fontWeight: '700', color: C.ink, fontSize: 13 },
});
