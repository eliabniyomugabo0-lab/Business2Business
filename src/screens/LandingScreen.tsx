import React from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';
import { C, Radius, Shadows, Spacing } from '../theme';

const FEATURES: { icon: keyof typeof Feather.glyphMap; title: string; desc: string }[] = [
  { icon: 'layers', title: 'Bulk Wholesale Catalog', desc: '40k+ SKUs with dynamic tiered contract pricing per buyer org.' },
  { icon: 'check-circle', title: 'Automated RFQ Approvals', desc: 'Pre-configured manager approval thresholds and credit checks.' },
  { icon: 'wifi-off', title: 'True Offline-First', desc: 'Build carts in warehouses or low-signal areas; auto-sync when online.' },
  { icon: 'refresh-cw', title: 'ERP Live Sync', desc: 'Dual-write connectors for Odoo, Sage, and enterprise back-offices.' },
];

const STEPS = [
  { n: '01', title: 'Connect Buyer Workspace', desc: 'Sign in with your organization credentials or Keycloak SSO.' },
  { n: '02', title: 'Quote & Order in Bulk', desc: 'Volume tier price auto-calculation with MOQ and pack enforcement.' },
  { n: '03', title: 'Track to Receiving Dock', desc: 'Live dispatch tracking, partial shipments, and signed delivery receipts.' },
];

export default function LandingScreen({ navigation }: any) {
  return (
    <ScrollView style={s.page} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
      {/* Brand Navigation Bar */}
      <View style={s.nav}>
        <View style={s.brandRow}>
          <View style={s.brandBadge}>
            <Ionicons name="cube" size={20} color="#FFFFFF" />
          </View>
          <Text style={s.brand}>TradeHub</Text>
        </View>
        <Pressable
          style={({ pressed }) => [s.signBtn, pressed && { opacity: 0.85 }]}
          onPress={() => navigation.navigate('Auth')}
        >
          <Text style={s.signBtnText}>Sign in</Text>
        </Pressable>
      </View>

      {/* Hero Section */}
      <View style={s.hero}>
        <View style={s.pill}>
          <View style={s.pulsingDot} />
          <Text style={s.pillText}>ENTERPRISE B2B PROCUREMENT</Text>
        </View>

        <Text style={s.heroTitle}>Procurement,{'\n'}minus the friction.</Text>
        <Text style={s.heroSub}>
          One modern application for multi-vendor wholesale catalogs, volume pricing, manager approvals, and ERP-synced orders.
        </Text>

        <View style={s.ctaGroup}>
          <Pressable
            style={({ pressed }) => [s.ctaPrimary, pressed && { transform: [{ scale: 0.98 }] }]}
            onPress={() => navigation.navigate('Auth')}
          >
            <Text style={s.ctaPrimaryText}>Start Ordering</Text>
            <Feather name="arrow-right" size={18} color="#FFFFFF" style={{ marginLeft: 6 }} />
          </Pressable>

          <Pressable
            style={({ pressed }) => [s.ctaSecondary, pressed && { opacity: 0.8 }]}
            onPress={() => navigation.navigate('Catalog')}
          >
            <Feather name="grid" size={16} color="#CBD5E1" style={{ marginRight: 8 }} />
            <Text style={s.ctaSecondaryText}>Browse Catalog</Text>
          </Pressable>
        </View>

        {/* Live Metrics */}
        <View style={s.statsCard}>
          <View style={s.statItem}>
            <Text style={s.statNumber}>2,400+</Text>
            <Text style={s.statLabel}>Verified Vendors</Text>
          </View>
          <View style={s.statDivider} />
          <View style={s.statItem}>
            <Text style={s.statNumber}>40,000+</Text>
            <Text style={s.statLabel}>Contract SKUs</Text>
          </View>
          <View style={s.statDivider} />
          <View style={s.statItem}>
            <Text style={s.statNumber}>99.98%</Text>
            <Text style={s.statLabel}>Sync Uptime</Text>
          </View>
        </View>
      </View>

      {/* Enterprise Social Proof */}
      <View style={s.trustSection}>
        <Text style={s.trustHeader}>TRUSTED BY LEADING DISTRIBUTORS & BUYERS</Text>
        <View style={s.logosRow}>
          {['AgriWholesale', 'BulkFoods Co', 'MedSupply Inc', 'BuildMart'].map((name) => (
            <View key={name} style={s.logoBadge}>
              <Feather name="check" size={12} color={C.primary} style={{ marginRight: 5 }} />
              <Text style={s.logoText}>{name}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Modern Feature Grid */}
      <View style={s.sectionHeader}>
        <Text style={s.sectionTag}>CAPABILITIES</Text>
        <Text style={s.sectionTitle}>Engineered for Wholesale Scale</Text>
      </View>

      <View style={s.featuresGrid}>
        {FEATURES.map((f) => (
          <View key={f.title} style={s.featureCard}>
            <View style={s.featureIconContainer}>
              <Feather name={f.icon} size={22} color={C.primary} />
            </View>
            <Text style={s.featureTitle}>{f.title}</Text>
            <Text style={s.featureDesc}>{f.desc}</Text>
          </View>
        ))}
      </View>

      {/* Step Guide */}
      <View style={s.sectionHeader}>
        <Text style={s.sectionTag}>WORKFLOW</Text>
        <Text style={s.sectionTitle}>From Cart to Dock in 3 Steps</Text>
      </View>

      <View style={s.stepsContainer}>
        {STEPS.map((st) => (
          <View key={st.n} style={s.stepCard}>
            <View style={s.stepNumberBadge}>
              <Text style={s.stepNumberText}>{st.n}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.stepTitle}>{st.title}</Text>
              <Text style={s.stepDesc}>{st.desc}</Text>
            </View>
          </View>
        ))}
      </View>

      {/* Testimonial Quote Card */}
      <View style={s.quoteCard}>
        <View style={s.quoteHeader}>
          <View style={s.starsRow}>
            {[1, 2, 3, 4, 5].map((i) => (
              <Ionicons key={i} name="star" size={15} color="#F59E0B" style={{ marginRight: 2 }} />
            ))}
          </View>
          <Text style={s.quoteBadge}>Verified Buyer</Text>
        </View>
        <Text style={s.quoteText}>
          "Quote approvals that previously took 3 days on email now finalize in minutes. The offline warehouse ordering alone has eliminated dispatch delays."
        </Text>
        <View style={s.quoteAuthorRow}>
          <View style={s.authorAvatar}>
            <Text style={s.authorAvatarText}>BF</Text>
          </View>
          <View>
            <Text style={s.authorName}>Head of Logistics & Procurement</Text>
            <Text style={s.authorCompany}>BulkFoods Regional Operations</Text>
          </View>
        </View>
      </View>

      {/* Bottom Conversion Section */}
      <View style={s.footerCallout}>
        <Text style={s.footerCalloutTitle}>Accelerate your supply chain.</Text>
        <Text style={s.footerCalloutSub}>Access tiered contracts, live stock availability, and multi-vendor quotes.</Text>
        <Pressable
          style={({ pressed }) => [s.ctaPrimary, { marginTop: 16 }, pressed && { opacity: 0.9 }]}
          onPress={() => navigation.navigate('Auth')}
        >
          <Text style={s.ctaPrimaryText}>Sign in to Workspace</Text>
          <Feather name="arrow-right" size={18} color="#FFFFFF" style={{ marginLeft: 6 }} />
        </Pressable>

        <View style={s.footerLinks}>
          <Text
            style={s.footerLegalLink}
            onPress={() => navigation.navigate('Legal', { doc: 'privacy' })}
          >
            Privacy Policy
          </Text>
          <Text style={{ color: '#94A3B8' }}>•</Text>
          <Text
            style={s.footerLegalLink}
            onPress={() => navigation.navigate('Legal', { doc: 'terms' })}
          >
            Terms of Trade
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.bg },
  content: { paddingBottom: 40, width: '100%', maxWidth: 1080, alignSelf: 'center' },
  
  // Navigation
  nav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.md,
    backgroundColor: C.surfaceDark,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center' },
  brandBadge: {
    width: 34,
    height: 34,
    borderRadius: Radius.md,
    backgroundColor: C.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    ...Shadows.glow,
  },
  brand: { color: '#FFFFFF', fontSize: 20, fontWeight: '900', letterSpacing: -0.3 },
  signBtn: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: Radius.full,
    ...Shadows.sm,
  },
  signBtnText: { fontWeight: '800', color: C.surfaceDark, fontSize: 13 },

  // Hero Section
  hero: {
    backgroundColor: C.surfaceDark,
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xxl,
    borderBottomLeftRadius: Radius.xxl,
    borderBottomRightRadius: Radius.xxl,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.4)',
    borderRadius: Radius.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginBottom: Spacing.lg,
  },
  pulsingDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#38BDF8',
    marginRight: 8,
  },
  pillText: { color: '#7DD3FC', fontSize: 11, fontWeight: '800', letterSpacing: 0.8 },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 36,
    fontWeight: '900',
    lineHeight: 42,
    letterSpacing: -0.5,
  },
  heroSub: {
    color: '#94A3B8',
    fontSize: 15,
    marginTop: 12,
    lineHeight: 23,
  },
  ctaGroup: { marginTop: Spacing.xl, gap: 10 },
  ctaPrimary: {
    flexDirection: 'row',
    backgroundColor: C.primary,
    borderRadius: Radius.lg,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.glow,
  },
  ctaPrimaryText: { color: '#FFFFFF', fontWeight: '800', fontSize: 16 },
  ctaSecondary: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: Radius.lg,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaSecondaryText: { color: '#E2E8F0', fontWeight: '600', fontSize: 15 },

  // Metrics Card
  statsCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: Spacing.xxl,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: Radius.lg,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
  },
  statItem: { flex: 1, alignItems: 'center' },
  statNumber: { color: '#FFFFFF', fontSize: 17, fontWeight: '900' },
  statLabel: { color: '#94A3B8', fontSize: 11, marginTop: 2, fontWeight: '500' },
  statDivider: { width: 1, height: 26, backgroundColor: '#334155' },

  // Social Proof
  trustSection: { paddingVertical: Spacing.xl, alignItems: 'center' },
  trustHeader: { color: '#94A3B8', fontSize: 11, fontWeight: '800', letterSpacing: 1.2, marginBottom: Spacing.md },
  logosRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center', paddingHorizontal: Spacing.lg },
  logoBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: Radius.full,
    paddingHorizontal: 12,
    paddingVertical: 7,
    ...Shadows.sm,
  },
  logoText: { color: C.textSecondary, fontWeight: '700', fontSize: 12 },

  // Section Headers
  sectionHeader: { paddingHorizontal: Spacing.xl, marginTop: Spacing.lg, marginBottom: Spacing.sm },
  sectionTag: { color: C.primary, fontSize: 11, fontWeight: '800', letterSpacing: 1.2 },
  sectionTitle: { fontSize: 22, fontWeight: '900', color: C.ink, marginTop: 4 },

  // Feature Grid
  featuresGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingHorizontal: Spacing.lg, marginTop: Spacing.sm },
  featureCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.lg,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: C.line,
    ...Shadows.sm,
  },
  featureIconContainer: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    backgroundColor: C.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  featureTitle: { fontWeight: '800', fontSize: 14, color: C.ink, lineHeight: 19 },
  featureDesc: { color: C.muted, fontSize: 12, marginTop: 6, lineHeight: 17 },

  // Steps
  stepsContainer: { paddingHorizontal: Spacing.lg, marginTop: Spacing.sm, gap: 10 },
  stepCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: '#FFFFFF',
    padding: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: C.line,
    ...Shadows.sm,
  },
  stepNumberBadge: {
    width: 38,
    height: 38,
    borderRadius: Radius.md,
    backgroundColor: C.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: C.lineStrong,
  },
  stepNumberText: { color: C.primary, fontWeight: '900', fontSize: 14 },
  stepTitle: { fontWeight: '800', color: C.ink, fontSize: 14 },
  stepDesc: { color: C.muted, fontSize: 12.5, marginTop: 3 },

  // Testimonial
  quoteCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.xxl,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: C.line,
    borderLeftWidth: 4,
    borderLeftColor: C.primary,
    ...Shadows.md,
  },
  quoteHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  starsRow: { flexDirection: 'row' },
  quoteBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: C.okText,
    backgroundColor: C.okBg,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  quoteText: {
    fontStyle: 'italic',
    color: C.textPrimary,
    fontSize: 14,
    lineHeight: 22,
  },
  quoteAuthorRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: Spacing.md },
  authorAvatar: {
    width: 36,
    height: 36,
    borderRadius: Radius.full,
    backgroundColor: C.dark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  authorAvatarText: { color: '#FFFFFF', fontWeight: '800', fontSize: 12 },
  authorName: { fontWeight: '800', color: C.ink, fontSize: 13 },
  authorCompany: { color: C.muted, fontSize: 11 },

  // Footer Callout
  footerCallout: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.xxl,
    padding: Spacing.xl,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: C.line,
    alignItems: 'center',
    ...Shadows.md,
  },
  footerCalloutTitle: { fontSize: 20, fontWeight: '900', color: C.ink, textAlign: 'center' },
  footerCalloutSub: { color: C.muted, fontSize: 13, textAlign: 'center', marginTop: 6, lineHeight: 19 },
  footerLinks: { flexDirection: 'row', gap: 12, alignItems: 'center', marginTop: Spacing.lg },
  footerLegalLink: { color: C.primary, fontSize: 13, fontWeight: '700', textDecorationLine: 'underline' },
});
