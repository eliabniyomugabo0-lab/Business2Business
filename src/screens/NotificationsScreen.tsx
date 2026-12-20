import React from 'react';
import { View, Text, FlatList, Pressable, StyleSheet } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useNotifyCenter, CenterItem } from '../store/notifyCenter';
import BottomBar from '../components/BottomBar';
import AppShell from '../components/AppShell';
import { useCart } from '../store/cart';
import { C, Radius, Shadows, Spacing } from '../theme';

const KIND_ICON: Record<CenterItem['kind'], keyof typeof Feather.glyphMap> = {
  order: 'package',
  chat: 'message-square',
  stock: 'alert-triangle',
  system: 'info',
};

export default function NotificationsScreen({ navigation }: any) {
  const items = useNotifyCenter((s) => s.items);
  const markAllRead = useNotifyCenter((s) => s.markAllRead);
  const markRead = useNotifyCenter((s) => s.markRead);
  const clear = useNotifyCenter((s) => s.clear);
  const cartCount = useCart((st) => st.count());
  const go = (r: string) => navigation.navigate(r);

  return (
    <View style={s.page}>
      <AppShell>
        <View style={s.header}>
          <View>
            <Text style={s.title}>Notifications</Text>
            <Text style={s.sub}>Order sync, chats, stock alerts — kept on-device.</Text>
          </View>
          <View style={s.actions}>
            <Pressable style={s.linkBtn} onPress={markAllRead} accessibilityRole="button">
              <Text style={s.linkText}>Mark read</Text>
            </Pressable>
            <Pressable style={s.linkBtn} onPress={clear} accessibilityRole="button">
              <Text style={s.linkText}>Clear</Text>
            </Pressable>
          </View>
        </View>

        <FlatList
          contentContainerStyle={s.list}
          data={items}
          keyExtractor={(i) => i.id}
          ListEmptyComponent={
            <View style={s.empty}>
              <Feather name="bell-off" size={36} color={C.textMuted} />
              <Text style={s.emptyTitle}>You're all caught up</Text>
              <Text style={s.emptySub}>Syncs, messages and alerts will appear here.</Text>
            </View>
          }
          renderItem={({ item }) => (
            <Pressable
              style={[s.card, !item.read && s.unreadCard]}
              onPress={() => markRead(item.id)}
            >
              <View style={s.iconWrap}>
                <Feather name={KIND_ICON[item.kind]} size={17} color={item.read ? C.muted : C.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.itemTitle}>{item.title}</Text>
                <Text style={s.itemBody}>{item.body}</Text>
                <Text style={s.itemAt}>{new Date(item.at).toLocaleString()}</Text>
              </View>
              {!item.read && <View style={s.dot} />}
            </Pressable>
          )}
        />
      </AppShell>
      <BottomBar active="More" cartCount={cartCount} onNavigate={go} onMore={() => go('Profile')} />
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.bg },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  title: { fontSize: 20, fontWeight: '900', color: C.ink },
  sub: { color: C.muted, fontSize: 12.5, marginTop: 2 },
  actions: { flexDirection: 'row', gap: 12 },
  linkBtn: { padding: 6 },
  linkText: { color: C.primary, fontWeight: '700', fontSize: 13 },
  list: { padding: Spacing.md, paddingTop: 4, paddingBottom: 24 },
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: C.line,
    ...Shadows.sm,
  },
  unreadCard: { borderColor: C.primaryBorder, backgroundColor: '#F8FBFF' },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: Radius.md,
    backgroundColor: C.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemTitle: { fontWeight: '800', color: C.ink, fontSize: 14 },
  itemBody: { color: C.textSecondary, fontSize: 13, marginTop: 2, lineHeight: 18 },
  itemAt: { color: C.textMuted, fontSize: 11, marginTop: 4 },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: C.primary, marginTop: 6 },
  empty: { alignItems: 'center', paddingVertical: 56, paddingHorizontal: 24 },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: C.ink, marginTop: 12 },
  emptySub: { color: C.muted, fontSize: 13, marginTop: 4, textAlign: 'center' },
});
