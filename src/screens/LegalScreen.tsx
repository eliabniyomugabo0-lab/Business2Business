import React from 'react';
import { ScrollView, View, Text, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { C, Radius, Shadows, Spacing } from '../theme';

const DOCS: Record<'privacy' | 'terms', { title: string; updated: string; icon: keyof typeof Feather.glyphMap; body: string[] }> = {
  privacy: {
    title: 'TradeHub Privacy Policy',
    updated: 'Effective September 2026 • Policy Version 1.2',
    icon: 'shield',
    body: [
      '1. Data Collected. Account profiles (organization identifier, authorized username, approval roles), active cart lines, quotations, confirmed order histories, invoices, delivery dock coordinates, supplier chat messages, and on-device telemetry consents. All data is initially persisted in secure on-device storage and synchronized to your distributor Anti-Corruption Layer (ACL) solely to facilitate wholesale procurement.',
      '2. Strict Usage Guarantees. No commercial sale or brokerage of buyer data. Zero third-party cross-app tracking. Direct communication contents are never analyzed for advertising. Vendor communications expose verified @handles — mobile phone numbers and personal contact credentials are never published.',
      '3. Consent Architecture. Strictly-necessary storage (authentication tokens, cart preservation, offline sync outbox) runs by default. Usage analytics, crash telemetry, and supplier promotional notices require affirmative consent, configurable anytime in Profile → Privacy & Data. Updating this policy version automatically prompts re-consent.',
      '4. Channel Privacy Controls. Optional 4-digit PIN lock for sensitive channels, confidential view-once messages that vanish after receipt, 15-minute message edit window, and pinned supplier notices. Bulk export of chat logs is disabled by corporate governance policy.',
      '5. Cryptographic Security. Auth tokens are stored in hardware-backed SecureStore on native devices with local fallback on web. All network requests enforce TLS encryption to the distributor ACL. High-value transactions exceeding $500 mandate multi-role manager approvals.',
      '6. Data Subject Rights. Full on-device data export and complete local deletion are accessible directly in Privacy & Data. Local deletion purges active sessions, cart state, outbox queues, and conversation records. Historical tax invoices already committed to the ERP ledger are retained per statutory commercial law.',
      '7. Retention Schedules. Active workspace records are maintained throughout contract tenure; aggregated spend telemetry is retained up to 24 months; operational support chats are archived after 12 months.',
    ],
  },
  terms: {
    title: 'Terms of Wholesale Trade',
    updated: 'Effective September 2026 • Version 1.2',
    icon: 'file-text',
    body: [
      '1. Ordering & Contract Pricing. Displayed rates reflect buyer-tier contract pricing confirmed at final checkout. Minimum Order Quantities (MOQ) and master pack size multiples are strictly enforced (e.g. 50 kg sacks distributed in packs of 10). Available stock is computed based on live Available-To-Promise (ATP) inventory; unexpected shortfalls are backordered with advance electronic notice.',
      '2. Payment Terms & Settlement. Settlement is supported via Bank Transfer (RTGS/SWIFT), M-Pesa Express, revolving Corporate Credit Lines, or commercial credit cards. Standard commercial terms (Due on receipt, Net 30, Net 60, Net 90) apply to credit-approved organizations. A valid Purchase Order (PO) number is mandatory on every transaction.',
      '3. Dispatch & Receiving Docks. Delivery options include Standard Carrier (2–3 business days), Express Next-Day dispatch, and scheduled warehouse dock slots. Commercial risk transfers upon physical delivery and signed receipt. Partial shipments are itemized and invoiced per delivered line.',
      '4. Returns & Discrepancies. Any delivery damages, transit shortages, or product discrepancies must be reported within 48 hours of physical receipt with photo documentation via the order dispute channel. Quality and batch test certificates accompany sensitive agricultural and chemical supplies.',
      '5. Commercial Fair Use. One workspace credential per authorized procurement officer. Orders exceeding designated approval thresholds require manager authorization. Submission of unauthorized PO numbers or commercial chargeback abuse results in immediate trading suspension.',
      '6. System of Record. The distributor ERP constitutes the authoritative system of record for inventory balance, contract unit price, and statutory tax invoices.',
    ],
  },
};

export default function LegalScreen({ route }: any) {
  const docKey = (route.params?.doc as 'privacy' | 'terms') ?? 'privacy';
  const doc = DOCS[docKey];

  return (
    <ScrollView style={s.page} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      {/* Document Header */}
      <View style={s.headerCard}>
        <View style={s.iconWrap}>
          <Feather name={doc.icon} size={24} color={C.primary} />
        </View>
        <Text style={s.title}>{doc.title}</Text>
        <Text style={s.updated}>{doc.updated}</Text>
      </View>

      {/* Clause Sections */}
      <View style={s.clausesContainer}>
        {doc.body.map((p) => {
          const parts = p.split('. ');
          const title = parts[0] + '.';
          const content = parts.slice(1).join('. ');

          return (
            <View key={title} style={s.clauseCard}>
              <Text style={s.clauseTitle}>{title}</Text>
              <Text style={s.clauseBody}>{content}</Text>
            </View>
          );
        })}
      </View>

      {/* Compliance Contact Footer */}
      <View style={s.footerCard}>
        <Feather name="info" size={16} color={C.primary} style={{ marginRight: 8 }} />
        <Text style={s.footerText}>
          For regulatory inquiries or ERP data erasure requests, please contact your organization administrator or compliance@tradehub.enterprise.
        </Text>
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.bg },
  content: { padding: Spacing.md, paddingBottom: 40 },

  headerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    alignItems: 'center',
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: C.line,
    ...Shadows.sm,
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: Radius.lg,
    backgroundColor: C.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  title: { fontSize: 20, fontWeight: '900', color: C.ink, textAlign: 'center' },
  updated: { color: C.muted, fontSize: 12, marginTop: 4, fontWeight: '600' },

  clausesContainer: { gap: 10 },
  clauseCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    ...Shadows.sm,
  },
  clauseTitle: { fontSize: 14, fontWeight: '800', color: C.ink, marginBottom: 4 },
  clauseBody: { fontSize: 13, color: C.textSecondary, lineHeight: 20 },

  footerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.primarySoft,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginTop: Spacing.md,
    borderWidth: 1,
    borderColor: C.primaryBorder,
  },
  footerText: { color: C.primaryDark, fontSize: 12, lineHeight: 17, flex: 1 },
});
