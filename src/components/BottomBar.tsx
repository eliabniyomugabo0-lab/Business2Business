import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, Radius, Shadows } from '../theme';

export type TabKey = 'Catalog' | 'Scan' | 'Cart' | 'Orders' | 'More';

type TabDef = {
  key: TabKey;
  icon: keyof typeof Feather.glyphMap;
  label: string;
  route?: string;
};

const TABS: TabDef[] = [
  { key: 'Catalog', icon: 'grid', label: 'Catalog', route: 'Catalog' },
  { key: 'Scan', icon: 'camera', label: 'Scan', route: 'Scan' },
  { key: 'Cart', icon: 'shopping-cart', label: 'Cart', route: 'Cart' },
  { key: 'Orders', icon: 'file-text', label: 'Orders', route: 'Orders' },
  { key: 'More', icon: 'more-horizontal', label: 'More' },
];

export default function BottomBar({
  active,
  cartCount,
  onNavigate,
  onMore,
}: {
  active: TabKey;
  cartCount: number;
  onNavigate: (route: string) => void;
  onMore: () => void;
}) {
  const insets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets.bottom, 10);

  return (
    <View style={[s.bar, { paddingBottom: bottomPadding }]}>
      {TABS.map((t) => {
        const isActive = t.key === active;
        return (
          <Pressable
            key={t.key}
            style={[s.tab, isActive && s.tabActive]}
            onPress={() => (t.key === 'More' ? onMore() : onNavigate(t.route!))}
          >
            <View style={s.iconWrap}>
              <Feather
                name={t.icon}
                size={21}
                color={isActive ? C.primary : C.muted}
              />
              {t.key === 'Cart' && cartCount > 0 && (
                <View style={s.badge}>
                  <Text style={s.badgeText}>{cartCount > 99 ? '99+' : cartCount}</Text>
                </View>
              )}
            </View>
            <Text style={[s.label, isActive && s.labelActive]}>{t.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: C.line,
    paddingTop: 8,
    paddingHorizontal: 8,
    width: '100%',
    maxWidth: 1080,
    alignSelf: 'center',
    ...Shadows.md,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 5,
    borderRadius: Radius.md,
  },
  tabActive: {
    backgroundColor: C.primarySoft,
  },
  iconWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    height: 26,
    width: 26,
  },
  label: {
    fontSize: 11,
    color: C.muted,
    marginTop: 3,
    fontWeight: '500',
    letterSpacing: 0.2,
  },
  labelActive: {
    color: C.primary,
    fontWeight: '700',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -10,
    backgroundColor: C.bad,
    borderRadius: Radius.full,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
});
