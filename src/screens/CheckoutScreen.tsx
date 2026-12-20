import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, TextInput, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useCart } from '../store/cart';
import { useOutbox } from '../store/outbox';
import { useSession } from '../store/session';
import { useAddresses, DELIVERY_SLOTS } from '../store/addresses';
import { api } from '../api/client';
import { needsApproval, APPROVAL_THRESHOLD } from '../api/pricing';
import { notify } from '../utils/notifications';
import { C, Radius, Shadows, Spacing } from '../theme';

const METHODS: { id: string; label: string; icon: keyof typeof Feather.glyphMap; desc: string }[] = [
  { id: 'Bank Transfer', label: 'Bank Transfer', icon: 'file-text', desc: 'Direct corporate RTGS / SWIFT wire' },
  { id: 'M-Pesa', label: 'M-Pesa Express', icon: 'smartphone', desc: 'Instant mobile business settlement' },
  { id: 'Credit Line', label: 'Corporate Credit', icon: 'award', desc: 'Draw against authorized revolving credit' },
  { id: 'Card', label: 'Corporate Card', icon: 'credit-card', desc: 'Visa / Mastercard commercial card' },
];

const TERMS = ['Due on receipt', 'Net 30', 'Net 60', 'Net 90'] as const;

export default function CheckoutScreen({ navigation }: any) {
  const { items, total, clear } = useCart();
  const { role } = useSession();
  const enqueue = useOutbox((s) => s.enqueue);

  const [method, setMethod] = useState(METHODS[0].id);
  const [terms, setTerms] = useState<(typeof TERMS)[number]>('Net 30');
  const [po, setPo] = useState('');
  const [notes, setNotes] = useState('');
  const [slot, setSlot] = useState<(typeof DELIVERY_SLOTS)[number]['id']>('std');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);
  // Guards against double submissions (especially for the approval path,
  // which does not clear the cart or navigate away).
  const [submitted, setSubmitted] = useState(false);
  const { list, defaultId, load, setDefault } = useAddresses();

  useEffect(() => {
    load();
  }, []);

  const subtotal = total();
  const slotInfo = DELIVERY_SLOTS.find((x) => x.id === slot)!;
  const deliveryFee = slotInfo?.fee ?? 0;
  const grandTotal = subtotal + deliveryFee;

  const approval = needsApproval(grandTotal, role);
  const moqBlocked = items.some((i) => (i.moq ?? 1) > i.qty || (i.qty % (i.packSize ?? 1) !== 0));

  const submit = async () => {
    if (!items.length || loading || submitted) return;
    if (!defaultId) {
      setStatus('Select a delivery dock before authorizing this order.');
      return;
    }
    if (!po.trim()) {
      setStatus('PO number is required for B2B accounting and invoice generation.');
      return;
    }
    if (moqBlocked) {
      setStatus('Please adjust your Cart quantities to satisfy minimum order quantities.');
      return;
    }

    const payload = {
      items: items.map((i) => ({
        productId: i.productId,
        qty: i.qty,
        unitPrice: i.unitPrice,
        vendorId: i.vendorId,
      })),
      method,
      terms,
      poNumber: po.trim(),
      notes,
      total: grandTotal,
      addressId: defaultId,
      deliverySlot: slot,
      deliveryFee,
    };

    setLoading(true);
    setStatus('');

    // Approval workflow: non-managers over threshold submit for sign-off
    if (approval) {
      await enqueue({ type: 'approval', payload: { ...payload, status: 'pending-approval' } });
      setStatus(`Submitted for Manager approval (order exceeds $${APPROVAL_THRESHOLD}).`);
      notify('Approval Requested', `Order ${po.trim()} routed for manager sign-off.`);
      setSubmitted(true);
      setLoading(false);
      return;
    }

    try {
      setStatus(`Processing ${method} • Terms: ${terms}…`);
      await api.post('/checkout', payload);
      clear();
      setSubmitted(true);
      setStatus(`Order ${po.trim()} placed successfully.`);
      notify('Order Placed', `PO ${po.trim()} • $${grandTotal.toFixed(2)} confirmed.`);
      navigation.navigate('Orders');
    } catch {
      await enqueue({ type: 'checkout', payload });
      setSubmitted(true);
      setStatus('Offline mode active. Order queued locally and will submit on reconnect.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={s.page} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      {/* Top Banner Alert if approval required */}
      {approval && (
        <View style={s.approvalBanner}>
          <Feather name="alert-circle" size={18} color={C.warn} style={{ marginRight: 8 }} />
          <View style={{ flex: 1 }}>
            <Text style={s.approvalTitle}>Manager Sign-Off Required</Text>
            <Text style={s.approvalDesc}>
              This order exceeds the ${APPROVAL_THRESHOLD} threshold for your current role ({role ?? 'buyer'}). It will be routed for sign-off.
            </Text>
          </View>
        </View>
      )}

      {/* Section 1: Purchase Order & Ref */}
      <View style={s.sectionCard}>
        <View style={s.sectionHeader}>
          <Feather name="file-text" size={17} color={C.primary} style={{ marginRight: 8 }} />
          <Text style={s.sectionTitle}>1. Invoicing & Purchase Order</Text>
        </View>
        <Text style={s.fieldLabel}>PURCHASE ORDER (PO) NUMBER *</Text>
        <TextInput
          style={s.textInput}
          value={po}
          onChangeText={setPo}
          placeholder="e.g. PO-2026-8841"
          autoCapitalize="characters"
          placeholderTextColor={C.textMuted}
        />
        <Text style={s.helperText}>Required for automated ERP two-way matching and VAT reporting.</Text>
      </View>

      {/* Section 2: Payment Method */}
      <View style={s.sectionCard}>
        <View style={s.sectionHeader}>
          <Feather name="credit-card" size={17} color={C.primary} style={{ marginRight: 8 }} />
          <Text style={s.sectionTitle}>2. Payment Tender & Terms</Text>
        </View>

        <Text style={s.fieldLabel}>SELECT SETTLEMENT METHOD</Text>
        <View style={s.methodsGrid}>
          {METHODS.map((m) => {
            const isSelected = method === m.id;
            return (
              <Pressable
                key={m.id}
                style={[s.methodCard, isSelected && s.methodCardSelected]}
                onPress={() => setMethod(m.id)}
              >
                <View style={s.methodIconRow}>
                  <Feather
                    name={m.icon}
                    size={18}
                    color={isSelected ? C.primary : C.muted}
                  />
                  <View style={[s.radioCircle, isSelected && s.radioCircleSelected]}>
                    {isSelected && <View style={s.radioDot} />}
                  </View>
                </View>
                <Text style={[s.methodLabel, isSelected && s.methodLabelSelected]}>{m.label}</Text>
                <Text style={s.methodDesc}>{m.desc}</Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[s.fieldLabel, { marginTop: 14 }]}>PAYMENT CREDIT TERMS</Text>
        <View style={s.termsRow}>
          {TERMS.map((t) => {
            const isSelected = terms === t;
            return (
              <Pressable
                key={t}
                style={[s.termChip, isSelected && s.termChipSelected]}
                onPress={() => setTerms(t)}
              >
                <Text style={[s.termChipText, isSelected && s.termChipTextSelected]}>{t}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Section 3: Delivery Location & Logistics */}
      <View style={s.sectionCard}>
        <View style={s.sectionHeader}>
          <Feather name="map-pin" size={17} color={C.primary} style={{ marginRight: 8 }} />
          <Text style={s.sectionTitle}>3. Receiving Facility & Dispatch</Text>
        </View>

        <Text style={s.fieldLabel}>DELIVERY DOCK</Text>
        {!list.length && (
          <View style={s.noDockBox}>
            <Feather name="map-pin" size={16} color={C.warn} style={{ marginRight: 6 }} />
            <Text style={s.noDockText}>No delivery docks configured — add one in Profile to dispatch.</Text>
          </View>
        )}
        <View style={s.addressesList}>
          {list.map((a) => {
            const isSelected = defaultId === a.id;
            return (
              <Pressable
                key={a.id}
                style={[s.addressCard, isSelected && s.addressCardSelected]}
                onPress={() => setDefault(a.id)}
              >
                <View style={s.addressRow}>
                  <View style={[s.radioCircle, isSelected && s.radioCircleSelected, { marginRight: 10 }]}>
                    {isSelected && <View style={s.radioDot} />}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[s.addressLabel, isSelected && s.addressLabelSelected]}>{a.label}</Text>
                    <Text style={s.addressDetail}>{a.detail}, {a.city}</Text>
                  </View>
                </View>
              </Pressable>
            );
          })}
        </View>

        <Text style={[s.fieldLabel, { marginTop: 14 }]}>DISPATCH TIMELINE</Text>
        <View style={s.slotGrid}>
          {DELIVERY_SLOTS.map((d) => {
            const isSelected = slot === d.id;
            return (
              <Pressable
                key={d.id}
                style={[s.slotCard, isSelected && s.slotCardSelected]}
                onPress={() => setSlot(d.id)}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={[s.slotLabel, isSelected && s.slotLabelSelected]}>{d.label}</Text>
                  <Text style={[s.slotFee, isSelected && s.slotFeeSelected]}>
                    {d.fee ? `+$${d.fee}` : 'Free'}
                  </Text>
                </View>
                <Text style={s.slotEta}>Estimated ETA: {d.etaDays} business days</Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[s.fieldLabel, { marginTop: 14 }]}>RECEIVING / DOCK NOTES (OPTIONAL)</Text>
        <TextInput
          style={s.textInput}
          value={notes}
          onChangeText={setNotes}
          placeholder="e.g. Dock 4, forklift required on delivery"
          placeholderTextColor={C.textMuted}
        />
      </View>

      {/* Section 4: Cost Breakdown */}
      <View style={s.sectionCard}>
        <View style={s.sectionHeader}>
          <Feather name="check-square" size={17} color={C.primary} style={{ marginRight: 8 }} />
          <Text style={s.sectionTitle}>Order Summary</Text>
        </View>

        <View style={s.summaryLine}>
          <Text style={s.summaryLabel}>Cart Items ({items.length})</Text>
          <Text style={s.summaryVal}>${subtotal.toFixed(2)}</Text>
        </View>

        <View style={s.summaryLine}>
          <Text style={s.summaryLabel}>Freight & Dock Logistics</Text>
          <Text style={s.summaryVal}>{deliveryFee > 0 ? `$${deliveryFee.toFixed(2)}` : 'Included'}</Text>
        </View>

        <View style={[s.summaryLine, s.summaryTotal]}>
          <Text style={s.totalLabel}>Total Invoice Amount</Text>
          <Text style={s.totalVal}>${grandTotal.toFixed(2)}</Text>
        </View>
      </View>

      {/* Status Notice */}
      {!!status && (
        <View style={s.statusNotice}>
          <Feather name="info" size={16} color={C.infoText} style={{ marginRight: 8 }} />
          <Text style={s.statusText}>{status}</Text>
        </View>
      )}

      {/* Order Action Button */}
      <Pressable
        style={({ pressed }) => [s.submitBtn, (loading || submitted) && { opacity: 0.7 }, pressed && { opacity: 0.9 }]}
        onPress={submit}
        disabled={loading || submitted}
      >
        {loading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <>
            <Text style={s.submitBtnText}>
              {submitted
                ? 'Order Submitted'
                : approval
                ? 'Request Approval & Dispatch'
                : `Authorize Order • $${grandTotal.toFixed(2)}`}
            </Text>
            <Feather name="arrow-right" size={18} color="#FFFFFF" style={{ marginLeft: 8 }} />
          </>
        )}
      </Pressable>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.bg },
  content: { padding: Spacing.md, paddingBottom: 40 },

  // Approval Banner
  approvalBanner: {
    flexDirection: 'row',
    backgroundColor: C.warnBg,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: C.warnBorder,
  },
  approvalTitle: { color: C.warnText, fontWeight: '800', fontSize: 13.5 },
  approvalDesc: { color: C.warnText, fontSize: 12, marginTop: 2, lineHeight: 17 },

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
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: C.ink },

  fieldLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: C.muted,
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  textInput: {
    backgroundColor: C.surfaceAlt,
    borderWidth: 1,
    borderColor: C.lineStrong,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 14,
    color: C.ink,
  },
  helperText: { color: C.muted, fontSize: 11.5, marginTop: 4 },

  // Payment Methods
  methodsGrid: { gap: 8 },
  methodCard: {
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: Radius.md,
    padding: 12,
    backgroundColor: '#FFFFFF',
  },
  methodCardSelected: {
    borderColor: C.primary,
    backgroundColor: C.primarySoft,
  },
  methodIconRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  radioCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: C.lineStrong,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  radioCircleSelected: {
    borderColor: C.primary,
  },
  radioDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: C.primary,
  },
  methodLabel: { fontWeight: '700', color: C.ink, fontSize: 13.5, marginTop: 4 },
  methodLabelSelected: { color: C.primaryDark },
  methodDesc: { color: C.muted, fontSize: 11.5, marginTop: 2 },

  // Terms Chips
  termsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  termChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: C.lineStrong,
    backgroundColor: '#FFFFFF',
  },
  termChipSelected: {
    backgroundColor: C.dark,
    borderColor: C.dark,
  },
  termChipText: { color: C.textSecondary, fontWeight: '600', fontSize: 12.5 },
  termChipTextSelected: { color: '#FFFFFF', fontWeight: '800' },

  // Address
  addressesList: { gap: 6 },
  noDockBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.warnBg,
    borderWidth: 1,
    borderColor: C.warnBorder,
    borderRadius: Radius.md,
    padding: 10,
    marginBottom: 8,
  },
  noDockText: { color: C.warnText, fontSize: 12, fontWeight: '600', flex: 1 },
  addressCard: {
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: Radius.md,
    padding: 12,
    backgroundColor: '#FFFFFF',
  },
  addressCardSelected: {
    borderColor: C.primary,
    backgroundColor: C.primarySoft,
  },
  addressRow: { flexDirection: 'row', alignItems: 'center' },
  addressLabel: { fontWeight: '700', color: C.ink, fontSize: 13 },
  addressLabelSelected: { color: C.primaryDark },
  addressDetail: { color: C.muted, fontSize: 12, marginTop: 1 },

  // Delivery Slots
  slotGrid: { gap: 6 },
  slotCard: {
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: Radius.md,
    padding: 12,
    backgroundColor: '#FFFFFF',
  },
  slotCardSelected: {
    borderColor: C.primary,
    backgroundColor: C.primarySoft,
  },
  slotLabel: { fontWeight: '700', color: C.ink, fontSize: 13 },
  slotLabelSelected: { color: C.primaryDark },
  slotFee: { fontWeight: '800', color: C.ink, fontSize: 13 },
  slotFeeSelected: { color: C.primaryDark },
  slotEta: { color: C.muted, fontSize: 11.5, marginTop: 2 },

  // Summary Lines
  summaryLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  summaryLabel: { color: C.muted, fontSize: 13 },
  summaryVal: { color: C.ink, fontWeight: '700', fontSize: 13 },
  summaryTotal: {
    borderTopWidth: 1,
    borderTopColor: C.line,
    paddingTop: 10,
    marginTop: 6,
  },
  totalLabel: { fontWeight: '800', color: C.ink, fontSize: 15 },
  totalVal: { fontWeight: '900', color: C.primary, fontSize: 20 },

  // Status Box
  statusNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.infoBg,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: C.infoBorder,
  },
  statusText: { color: C.infoText, fontSize: 13, fontWeight: '600', flex: 1 },

  // Submit CTA
  submitBtn: {
    flexDirection: 'row',
    backgroundColor: C.primary,
    borderRadius: Radius.lg,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    ...Shadows.glow,
  },
  submitBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 16 },
});
