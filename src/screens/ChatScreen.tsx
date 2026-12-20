import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, FlatList, Pressable, TextInput, StyleSheet, Modal, ScrollView } from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useChat, mockTranslate, EDIT_WINDOW_MS, MAX_PINS, ChatMsg, Thread } from '../store/chat';
import { useNetwork } from '../store/network';
import { C, Radius, Shadows, Spacing } from '../theme';

// Text formatting: *bold* _italic_ ~strike~ `mono` + "- " bullets
function Formatted({ text }: { text: string }) {
  const lines = text.split('\n');
  return (
    <Text>
      {lines.map((ln, li) => (
        <Text key={li}>
          {ln.startsWith('- ') ? '• ' + ln.slice(2) : renderInline(ln)}
          {li < lines.length - 1 ? '\n' : ''}
        </Text>
      ))}
    </Text>
  );
}

function renderInline(text: string) {
  const re = /(\*[^*]+\*|_[^_]+_|~[^~]+~|`[^`]+`)/g;
  const parts = text.split(re);
  return parts.map((p, i) => {
    if (/^\*[^*]+\*$/.test(p)) return <Text key={i} style={{ fontWeight: '800' }}>{p.slice(1, -1)}</Text>;
    if (/^_[^_]+_$/.test(p)) return <Text key={i} style={{ fontStyle: 'italic' }}>{p.slice(1, -1)}</Text>;
    if (/^~[^~]+~$/.test(p)) return <Text key={i} style={{ textDecorationLine: 'line-through' }}>{p.slice(1, -1)}</Text>;
    if (/^`[^`]+`$/.test(p)) return <Text key={i} style={{ fontFamily: 'monospace', backgroundColor: 'rgba(0,0,0,0.06)' }}>{p.slice(1, -1)}</Text>;
    return <Text key={i}>{p}</Text>;
  });
}

const fmtTime = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

function TicksDisplay({ ticks }: { ticks: string }) {
  if (ticks === 'read') return <Ionicons name="checkmark-done" size={13} color="#2563EB" />;
  if (ticks === 'delivered') return <Ionicons name="checkmark-done" size={13} color="#94A3B8" />;
  if (ticks === 'sent') return <Ionicons name="checkmark" size={13} color="#94A3B8" />;
  if (ticks === 'sending') return <Text style={{ fontSize: 10, color: '#94A3B8' }}>…</Text>;
  if (ticks === 'queued') return <Ionicons name="time-outline" size={12} color="#D97706" />;
  if (ticks === 'failed') return <Ionicons name="alert-circle" size={12} color="#DC2626" />;
  return <Ionicons name="checkmark" size={13} color="#94A3B8" />;
}

type Filter = 'All' | 'Unread' | 'Groups' | 'Vendors';

export default function ChatScreen({ route }: any) {
  const {
    threads, load, send, ensureThread, editMessage, deleteMessage, togglePin,
    markRead, openViewOnce, createGroup, addEvent, chatPin, setChatPin, unlockThread, lockThread, unlocked,
    retryMessage, typing,
  } = useChat();

  const isConnected = useNetwork((s) => s.isConnected);
  const [activeId, setActiveId] = useState<string | null>(route.params?.threadId ?? null);
  const [draft, setDraft] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('All');
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [menuMsg, setMenuMsg] = useState<string | null>(null);
  const [translated, setTranslated] = useState<string[]>([]);
  const [viewOnceNext, setViewOnceNext] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [showNewGroup, setShowNewGroup] = useState(false);
  const [showAttach, setShowAttach] = useState(false);
  const [calling, setCalling] = useState<string | null>(null);

  useEffect(() => { load(); }, []);
  useEffect(() => {
    if (route.params?.threadId) {
      ensureThread(route.params.threadId, route.params.title ?? 'Support chat', route.params.orderId);
      setActiveId(route.params.threadId);
    }
  }, [route.params]);

  const active: Thread | null = threads.find((t) => t.id === activeId) ?? null;
  const activeMsgCount = active?.messages.length ?? 0;
  useEffect(() => { if (activeId) markRead(activeId); }, [activeId, activeMsgCount]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    const pinMatch = chatPin && search === chatPin;
    return threads.filter((t) => {
      if (t.locked && !pinMatch && !unlocked.includes(t.id)) {
        // listed but preview hidden
      }
      if (filter === 'Unread' && t.unread === 0) return false;
      if (filter === 'Groups' && t.kind !== 'group') return false;
      if (filter === 'Vendors' && !(t.kind === 'direct' || (t.kind === 'group' && t.members))) return false;
      if (q && chatPin && q === chatPin) return true;
      if (q && !(t.title.toLowerCase().includes(q) || t.username?.includes(q))) return false;
      return true;
    }).sort((a, b) => +new Date(b.lastAt) - +new Date(a.lastAt));
  }, [threads, search, filter, chatPin, unlocked]);

  const openThread = (t: Thread) => {
    setActiveId(t.id);
    setReplyTo(null);
    setEditing(null);
    markRead(t.id);
  };

  const submit = () => {
    if (!active || !draft.trim()) return;
    if (editing) {
      editMessage(active.id, editing, draft.trim());
      setEditing(null);
      setDraft('');
      return;
    }
    send(active.id, draft.trim(), { replyToId: replyTo ?? undefined, viewOnce: viewOnceNext || undefined });
    setDraft('');
    setReplyTo(null);
    setViewOnceNext(false);
  };

  const sendVoiceMock = () => {
    if (!active) return;
    send(active.id, 'Voice note (0:18)', {
      kind: 'voice',
      durationSec: 18,
      transcript: 'Transcript: Confirming 30 sacks Thursday delivery, keep current Net-30 quote price.',
    });
    setShowAttach(false);
  };

  const sendEvent = () => {
    if (!active) return;
    addEvent(active.id, { title: 'Dock receiving slot', date: 'Tomorrow at 10:00 AM', location: active.title });
    setShowAttach(false);
  };

  const isLocked = active && active.locked && !unlocked.includes(active.id);

  // 1. Thread List Screen
  if (!active) {
    return (
      <View style={s.page}>
        <View style={s.listHead}>
          <View>
            <Text style={s.listTitle}>Supplier Communications</Text>
            <Text style={s.listSub}>Wholesale RFQs, dispatch updates, and buying groups</Text>
          </View>
          <Pressable style={s.newGroupBtn} onPress={() => setShowNewGroup(true)}>
            <Feather name="plus" size={15} color="#FFFFFF" style={{ marginRight: 4 }} />
            <Text style={s.newGroupBtnT}>Group</Text>
          </Pressable>
        </View>

        {/* Search & Secret Code Bar */}
        <View style={s.searchWrap}>
          <Feather name="search" size={16} color={C.muted} style={{ marginRight: 8 }} />
          <TextInput
            style={s.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search channels or enter secret code…"
            placeholderTextColor={C.textMuted}
          />
          {!!search && (
            <Pressable onPress={() => setSearch('')}>
              <Feather name="x" size={16} color={C.muted} />
            </Pressable>
          )}
        </View>

        {/* Filters */}
        <View style={s.filtersRow}>
          {(['All', 'Unread', 'Groups', 'Vendors'] as Filter[]).map((f) => {
            const isSel = filter === f;
            return (
              <Pressable
                key={f}
                style={[s.filterChip, isSel && s.filterChipActive]}
                onPress={() => setFilter(f)}
              >
                <Text style={[s.filterChipText, isSel && s.filterChipTextActive]}>{f}</Text>
              </Pressable>
            );
          })}
        </View>

        {/* Channel List */}
        <FlatList
          data={filtered}
          keyExtractor={(t) => t.id}
          showsVerticalScrollIndicator={false}
          initialNumToRender={12}
          maxToRenderPerBatch={10}
          windowSize={11}
          updateCellsBatchingPeriod={50}
          renderItem={({ item }) => {
            const last = item.messages[item.messages.length - 1];
            const locked = item.locked && !unlocked.includes(item.id) && search !== chatPin;

            return (
              <Pressable
                style={({ pressed }) => [s.threadCard, pressed && { backgroundColor: C.surfaceAlt }]}
                onPress={() => openThread(item)}
              >
                <View style={s.avatarBox}>
                  <Feather
                    name={
                      item.kind === 'group'
                        ? 'users'
                        : item.kind === 'self'
                        ? 'bookmark'
                        : item.kind === 'broadcast'
                        ? 'radio'
                        : 'user'
                    }
                    size={20}
                    color={C.primary}
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <View style={s.threadHeaderRow}>
                    <Text style={s.threadTitle}>{locked ? 'Locked Channel' : item.title}</Text>
                    <Text style={s.threadTime}>{last ? fmtTime(last.at) : ''}</Text>
                  </View>

                  <View style={s.threadPreviewRow}>
                    <Text style={s.threadPreviewText} numberOfLines={1}>
                      {locked
                        ? 'Enter channel PIN to decrypt preview'
                        : last
                        ? `${last.from === 'me' ? 'You: ' : ''}${last.viewOnce && !last.viewed ? 'View-once note' : last.text}`
                        : item.username ?? ''}
                    </Text>

                    {item.unread > 0 && (
                      <View style={s.unreadBadge}>
                        <Text style={s.unreadBadgeText}>{item.unread}</Text>
                      </View>
                    )}
                  </View>

                  {!!item.pinnedIds.length && (
                    <View style={s.pinIndicator}>
                      <Feather name="flag" size={10} color={C.warn} style={{ marginRight: 3 }} />
                      <Text style={s.pinText}>{item.pinnedIds.length} pinned notice</Text>
                    </View>
                  )}
                </View>
              </Pressable>
            );
          }}
          ListEmptyComponent={
            <View style={s.emptyChatBox}>
              <Feather name="message-square" size={36} color={C.textMuted} />
              <Text style={s.emptyChatTitle}>No channels found</Text>
              <Text style={s.emptyChatSub}>Direct vendor conversations and order updates will appear here.</Text>
            </View>
          }
        />

        {/* New Buying Group Modal */}
        <Modal visible={showNewGroup} transparent animationType="slide" onRequestClose={() => setShowNewGroup(false)}>
          <Pressable style={s.modalOverlay} onPress={() => setShowNewGroup(false)}>
            <Pressable style={s.groupModalCard} onPress={(e) => e.stopPropagation()}>
              <Text style={s.groupModalTitle}>Create Buying Community</Text>
              <Text style={s.groupModalSub}>Group procurement officers and supplier reps into a shared channel.</Text>

              <Pressable
                style={s.createGroupBtn}
                onPress={() => {
                  const g = createGroup('Grain Buying Syndicate', ['@agriwholesale', '@warehouse_mgr']);
                  setShowNewGroup(false);
                  setActiveId(g.id);
                }}
              >
                <Text style={s.createGroupBtnText}>Create Group with AgriWholesale</Text>
              </Pressable>
            </Pressable>
          </Pressable>
        </Modal>
      </View>
    );
  }

  // 2. PIN Locked Screen
  if (isLocked) {
    return (
      <View style={s.page}>
        <View style={s.activeHeader}>
          <Pressable onPress={() => setActiveId(null)} style={{ padding: 4 }}>
            <Feather name="arrow-left" size={22} color="#FFFFFF" />
          </Pressable>
          <Text style={s.activeTitle}>{active.title}</Text>
        </View>

        <View style={s.pinCenter}>
          <View style={s.pinLockCircle}>
            <Feather name="lock" size={32} color={C.primary} />
          </View>
          <Text style={s.pinTitle}>Protected Channel</Text>
          <Text style={s.pinSub}>Enter your 4-digit security PIN to unlock this conversation.</Text>

          <TextInput
            style={s.pinInput}
            value={pinInput}
            onChangeText={setPinInput}
            secureTextEntry
            keyboardType="numeric"
            placeholder={chatPin ? 'PIN' : 'Create 4-Digit PIN'}
            placeholderTextColor={C.textMuted}
          />

          <Pressable
            style={s.unlockBtn}
            onPress={() => {
              if (!chatPin) {
                if (pinInput.length >= 4) {
                  setChatPin(pinInput);
                  setPinInput('');
                }
              } else if (unlockThread(active.id, pinInput)) {
                setPinInput('');
              }
            }}
          >
            <Text style={s.unlockBtnText}>{chatPin ? 'Unlock Conversation' : 'Save New PIN'}</Text>
          </Pressable>

          <Pressable onPress={() => setActiveId(null)} style={{ marginTop: 12 }}>
            <Text style={s.backLink}>Cancel & Return</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const pinned = active.pinnedIds.map((id) => active.messages.find((m) => m.id === id)).filter(Boolean) as ChatMsg[];
  const replyTarget = replyTo ? active.messages.find((m) => m.id === replyTo) : null;

  // 3. Active Chat Thread View
  return (
    <View style={s.page}>
      {/* Active Header */}
      <View style={s.activeHeader}>
        <Pressable onPress={() => setActiveId(null)} style={{ padding: 4, marginRight: 6 }}>
          <Feather name="arrow-left" size={22} color="#FFFFFF" />
        </Pressable>

        <View style={s.activeAvatar}>
          <Feather
            name={active.kind === 'group' ? 'users' : 'user'}
            size={16}
            color="#FFFFFF"
          />
        </View>

        <View style={{ flex: 1, marginLeft: 8 }}>
          <Text style={s.activeTitle} numberOfLines={1}>{active.title}</Text>
          <Text style={s.activeSub} numberOfLines={1}>
            {active.kind === 'group'
              ? `${active.members?.length ?? 2} suppliers online`
              : active.username ?? 'online'}
          </Text>
        </View>

        <Pressable
          onPress={() => {
            setCalling('VoIP call in progress… (Audio gateway online)');
            setTimeout(() => setCalling(null), 2000);
          }}
          style={s.headerActionBtn}
        >
          <Feather name="phone" size={17} color="#FFFFFF" />
        </Pressable>

        <Pressable
          onPress={() => {
            setCalling('Video consultation… (Carrier bridge online)');
            setTimeout(() => setCalling(null), 2000);
          }}
          style={s.headerActionBtn}
        >
          <Feather name="video" size={17} color="#FFFFFF" />
        </Pressable>

        <Pressable
          onPress={() => lockThread(active.id, !active.locked)}
          style={s.headerActionBtn}
        >
          <Feather name={active.locked ? 'unlock' : 'lock'} size={17} color="#FFFFFF" />
        </Pressable>
      </View>

      {/* Call toast */}
      {!!calling && (
        <View style={s.callingToast}>
          <Feather name="phone-call" size={14} color="#FFFFFF" style={{ marginRight: 6 }} />
          <Text style={s.callingToastText}>{calling}</Text>
        </View>
      )}

      {/* Pinned Messages Bar */}
      {!!pinned.length && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.pinnedBar}>
          {pinned.map((p) => (
            <View key={p.id} style={s.pinnedChip}>
              <Feather name="flag" size={12} color={C.warn} style={{ marginRight: 4 }} />
              <Text numberOfLines={1} style={s.pinnedChipText}>{p.text}</Text>
            </View>
          ))}
        </ScrollView>
      )}

      {/* Messages Feed */}
      <FlatList
        contentContainerStyle={s.messagesFeed}
        data={active.messages}
        keyExtractor={(m) => m.id}
        showsVerticalScrollIndicator={false}
        initialNumToRender={20}
        maxToRenderPerBatch={10}
        windowSize={11}
        updateCellsBatchingPeriod={50}
        renderItem={({ item }) => {
          const mine = item.from === 'me';
          const reply = item.replyToId ? active.messages.find((m) => m.id === item.replyToId) : null;
          const canEdit = mine && item.kind === 'text' && Date.now() - new Date(item.at).getTime() < EDIT_WINDOW_MS;
          const isPinned = active.pinnedIds.includes(item.id);
          const showTr = translated.includes(item.id);

          if (item.kind === 'system') {
            return (
              <View style={s.systemBanner}>
                <Text style={s.systemBannerText}>{item.text}</Text>
              </View>
            );
          }

          if (item.viewOnce && !item.viewed && !mine) {
            return (
              <Pressable
                style={[s.bubble, s.bubbleThem]}
                onPress={() => openViewOnce(active.id, item.id)}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Feather name="eye" size={15} color={C.primary} style={{ marginRight: 6 }} />
                  <Text style={s.viewOnceText}>View-once confidential note • Tap to view</Text>
                </View>
              </Pressable>
            );
          }

          if (item.viewOnce && item.viewed) {
            return (
              <View style={[s.bubble, mine ? s.bubbleMe : s.bubbleThem]}>
                <Text style={s.openedViewOnceText}>Confidential note vanished</Text>
              </View>
            );
          }

          return (
            <Pressable
              style={[
                s.bubble,
                mine ? s.bubbleMe : s.bubbleThem,
                isPinned && s.bubblePinned,
              ]}
              onLongPress={() => setMenuMsg(menuMsg === item.id ? null : item.id)}
            >
              {/* Quoted reply */}
              {!!reply && (
                <View style={s.quoteBox}>
                  <Text numberOfLines={1} style={s.quoteText}>
                    {reply.text}
                  </Text>
                </View>
              )}

              {/* Event payload */}
              {item.kind === 'event' ? (
                <View style={s.eventCard}>
                  <View style={s.eventHeader}>
                    <Feather name="calendar" size={16} color={C.primary} style={{ marginRight: 6 }} />
                    <Text style={s.eventTitle}>{item.event?.title}</Text>
                  </View>
                  <Text style={s.eventDate}>{item.event?.date}</Text>
                  <View style={s.eventRsvp}>
                    <Text style={s.eventRsvpText}>RSVP: Confirmed Dock Ready</Text>
                  </View>
                </View>
              ) : item.kind === 'voice' ? (
                <View style={s.voiceCard}>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Feather name="play-circle" size={20} color={mine ? C.primary : C.ink} style={{ marginRight: 8 }} />
                    <Text style={s.voiceDuration}>Voice Note ({item.durationSec ?? 0}s)</Text>
                  </View>
                  {!!item.transcript && (
                    <Text style={s.voiceTranscript}>{item.transcript}</Text>
                  )}
                </View>
              ) : (
                <View>
                  {!mine && !!item.senderName && (
                    <Text style={s.senderHandle}>{item.senderName}</Text>
                  )}
                  <Formatted text={showTr ? mockTranslate(item.text, 'sw') : item.text} />
                  {showTr && <Text style={s.translateTag}>— Auto-translated EN ➔ SW</Text>}
                </View>
              )}

              {/* Timestamp and Ticks */}
              <View style={s.metaFooter}>
                <Text style={s.metaTime}>
                  {fmtTime(item.at)}
                  {item.editedAt ? ' • edited' : ''}
                </Text>
                {mine && (
                  <View style={{ marginLeft: 4 }}>
                    <TicksDisplay ticks={item.ticks} />
                  </View>
                )}
              </View>

              {/* Retry row if failed/offline */}
              {mine && (item.ticks === 'queued' || item.ticks === 'failed') && (
                <Pressable style={s.retryNotice} onPress={() => retryMessage(active.id, item.id)}>
                  <Feather name="rotate-cw" size={11} color={C.badText} style={{ marginRight: 4 }} />
                  <Text style={s.retryNoticeText}>
                    {isConnected === false ? 'Queued offline — tap to retry' : 'Failed to deliver — tap to retry'}
                  </Text>
                </Pressable>
              )}

              {/* Long Press Actions Menu */}
              {menuMsg === item.id && (
                <View style={s.bubbleMenu}>
                  <Pressable style={s.menuItem} onPress={() => { setReplyTo(item.id); setMenuMsg(null); }}>
                    <Feather name="corner-up-left" size={13} color={C.ink} style={{ marginRight: 6 }} />
                    <Text style={s.menuItemText}>Reply</Text>
                  </Pressable>

                  {canEdit && (
                    <Pressable style={s.menuItem} onPress={() => { setEditing(item.id); setDraft(item.text); setMenuMsg(null); }}>
                      <Feather name="edit-2" size={13} color={C.ink} style={{ marginRight: 6 }} />
                      <Text style={s.menuItemText}>Edit Message</Text>
                    </Pressable>
                  )}

                  <Pressable style={s.menuItem} onPress={() => { togglePin(active.id, item.id); setMenuMsg(null); }}>
                    <Feather name="flag" size={13} color={C.ink} style={{ marginRight: 6 }} />
                    <Text style={s.menuItemText}>{isPinned ? 'Unpin' : 'Pin Notice'}</Text>
                  </Pressable>

                  <Pressable style={s.menuItem} onPress={() => {
                    setTranslated(showTr ? translated.filter((t) => t !== item.id) : [...translated, item.id]);
                    setMenuMsg(null);
                  }}>
                    <Feather name="globe" size={13} color={C.ink} style={{ marginRight: 6 }} />
                    <Text style={s.menuItemText}>{showTr ? 'Original' : 'Translate EN ➔ SW'}</Text>
                  </Pressable>

                  {mine && (
                    <Pressable style={[s.menuItem, { borderBottomWidth: 0 }]} onPress={() => { deleteMessage(active.id, item.id); setMenuMsg(null); }}>
                      <Feather name="trash-2" size={13} color={C.bad} style={{ marginRight: 6 }} />
                      <Text style={[s.menuItemText, { color: C.bad }]}>Delete</Text>
                    </Pressable>
                  )}
                </View>
              )}
            </Pressable>
          );
        }}
      />

      {/* Reply Preview Bar */}
      {!!replyTarget && (
        <View style={s.replyBanner}>
          <View style={{ flex: 1 }}>
            <Text style={s.replyToLabel}>Replying to {replyTarget.senderName ?? 'Message'}</Text>
            <Text numberOfLines={1} style={s.replyToContent}>{replyTarget.text}</Text>
          </View>
          <Pressable onPress={() => setReplyTo(null)} style={{ padding: 4 }}>
            <Feather name="x" size={16} color={C.muted} />
          </Pressable>
        </View>
      )}

      {/* Editing Banner */}
      {editing && (
        <View style={s.replyBanner}>
          <Text style={s.replyToLabel}>Editing message…</Text>
          <Pressable onPress={() => { setEditing(null); setDraft(''); }} style={{ padding: 4 }}>
            <Feather name="x" size={16} color={C.muted} />
          </Pressable>
        </View>
      )}

      {/* Typing Indicator */}
      {!!typing[active.id] && (
        <View style={s.typingIndicator}>
          <Text style={s.typingText}>● Supplier representative is typing…</Text>
        </View>
      )}

      {/* Offline Status */}
      {isConnected === false && (
        <View style={s.offlineIndicator}>
          <Feather name="wifi-off" size={12} color="#FFFFFF" style={{ marginRight: 6 }} />
          <Text style={s.offlineText}>Offline — messages queue locally and deliver on reconnect</Text>
        </View>
      )}

      {/* Composer Dock */}
      <View style={s.composer}>
        <Pressable
          style={({ pressed }) => [s.attachBtn, pressed && { opacity: 0.8 }]}
          onPress={() => setShowAttach(!showAttach)}
        >
          <Feather name="plus" size={20} color={C.primary} />
        </Pressable>

        <TextInput
          style={s.composerInput}
          value={draft}
          onChangeText={setDraft}
          placeholder={editing ? 'Edit message…' : 'Type message… (supports *bold*, `mono`)'}
          placeholderTextColor={C.textMuted}
          onSubmitEditing={submit}
        />

        <Pressable
          style={({ pressed }) => [s.sendBtn, pressed && { transform: [{ scale: 0.95 }] }]}
          onPress={submit}
        >
          <Feather name={editing ? 'check' : 'send'} size={17} color="#FFFFFF" />
        </Pressable>
      </View>

      {/* Attachment Bottom Sheet */}
      {showAttach && (
        <View style={s.attachmentSheet}>
          <Pressable style={s.attachRow} onPress={sendVoiceMock}>
            <View style={[s.attachIconCircle, { backgroundColor: C.infoBg }]}>
              <Feather name="mic" size={17} color={C.primary} />
            </View>
            <View>
              <Text style={s.attachTitle}>Voice Note & AI Transcript</Text>
              <Text style={s.attachSub}>Simulate dispatch order memo</Text>
            </View>
          </Pressable>

          <Pressable
            style={s.attachRow}
            onPress={() => {
              setViewOnceNext(true);
              setShowAttach(false);
            }}
          >
            <View style={[s.attachIconCircle, { backgroundColor: C.purpleBg }]}>
              <Feather name="eye" size={17} color={C.purpleText} />
            </View>
            <View>
              <Text style={s.attachTitle}>View-Once Confidential Note</Text>
              <Text style={s.attachSub}>Self-destructs after recipient opens</Text>
            </View>
          </Pressable>

          <Pressable style={s.attachRow} onPress={sendEvent}>
            <View style={[s.attachIconCircle, { backgroundColor: C.okBg }]}>
              <Feather name="calendar" size={17} color={C.okText} />
            </View>
            <View>
              <Text style={s.attachTitle}>Schedule Dock Delivery</Text>
              <Text style={s.attachSub}>Create receiving slot calendar item</Text>
            </View>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.bg },

  // List Screen
  listHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
    backgroundColor: C.surfaceDark,
  },
  listTitle: { color: '#FFFFFF', fontSize: 19, fontWeight: '900' },
  listSub: { color: '#94A3B8', fontSize: 12, marginTop: 2 },
  newGroupBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.full,
  },
  newGroupBtnT: { color: '#FFFFFF', fontWeight: '800', fontSize: 12.5 },

  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    marginHorizontal: Spacing.md,
    marginVertical: Spacing.sm,
    paddingHorizontal: 14,
    borderRadius: Radius.full,
    borderWidth: 1,
    borderColor: C.line,
  },
  searchInput: { flex: 1, paddingVertical: 9, fontSize: 13.5, color: C.ink },

  filtersRow: { flexDirection: 'row', gap: 8, paddingHorizontal: Spacing.md, paddingBottom: Spacing.sm },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: C.lineStrong,
  },
  filterChipActive: { backgroundColor: C.dark, borderColor: C.dark },
  filterChipText: { color: C.textSecondary, fontWeight: '600', fontSize: 12 },
  filterChipTextActive: { color: '#FFFFFF', fontWeight: '800' },

  threadCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.lineSubtle,
  },
  avatarBox: {
    width: 44,
    height: 44,
    borderRadius: Radius.full,
    backgroundColor: C.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  threadHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  threadTitle: { fontWeight: '800', color: C.ink, fontSize: 14 },
  threadTime: { color: C.muted, fontSize: 11 },
  threadPreviewRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 3 },
  threadPreviewText: { color: C.muted, fontSize: 12.5, flex: 1 },
  unreadBadge: {
    backgroundColor: C.primary,
    borderRadius: Radius.full,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
    marginLeft: 6,
  },
  unreadBadgeText: { color: '#FFFFFF', fontWeight: '800', fontSize: 10 },
  pinIndicator: { flexDirection: 'row', alignItems: 'center', marginTop: 3 },
  pinText: { color: C.warn, fontSize: 10.5, fontWeight: '700' },

  emptyChatBox: { alignItems: 'center', paddingVertical: 60, paddingHorizontal: 24 },
  emptyChatTitle: { fontSize: 17, fontWeight: '800', color: C.ink, marginTop: 12 },
  emptyChatSub: { color: C.muted, fontSize: 13, textAlign: 'center', marginTop: 4 },

  // Group Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.5)', justifyContent: 'flex-end' },
  groupModalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: Radius.xxl,
    borderTopRightRadius: Radius.xxl,
    padding: Spacing.xl,
  },
  groupModalTitle: { fontSize: 18, fontWeight: '900', color: C.ink },
  groupModalSub: { color: C.muted, fontSize: 13, marginTop: 4, marginBottom: 16 },
  createGroupBtn: {
    backgroundColor: C.primary,
    paddingVertical: 14,
    borderRadius: Radius.md,
    alignItems: 'center',
  },
  createGroupBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },

  // PIN Gate
  pinCenter: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl },
  pinLockCircle: {
    width: 64,
    height: 64,
    borderRadius: Radius.full,
    backgroundColor: C.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  pinTitle: { fontSize: 19, fontWeight: '900', color: C.ink },
  pinSub: { color: C.muted, fontSize: 13, textAlign: 'center', marginTop: 4, marginBottom: Spacing.lg },
  pinInput: {
    borderWidth: 1,
    borderColor: C.lineStrong,
    borderRadius: Radius.md,
    paddingVertical: 12,
    width: 180,
    textAlign: 'center',
    fontSize: 20,
    fontWeight: '800',
    backgroundColor: '#FFFFFF',
  },
  unlockBtn: {
    backgroundColor: C.primary,
    borderRadius: Radius.md,
    paddingHorizontal: 24,
    paddingVertical: 12,
    marginTop: 14,
  },
  unlockBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  backLink: { color: C.primary, fontWeight: '700', fontSize: 13 },

  // Active Header
  activeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.surfaceDark,
    paddingHorizontal: Spacing.md,
    paddingTop: 10,
    paddingBottom: 10,
  },
  activeAvatar: {
    width: 32,
    height: 32,
    borderRadius: Radius.full,
    backgroundColor: C.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeTitle: { color: '#FFFFFF', fontWeight: '800', fontSize: 14.5 },
  activeSub: { color: '#94A3B8', fontSize: 11 },
  headerActionBtn: { padding: 6, marginLeft: 6 },
  callingToast: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.primaryDark,
    paddingVertical: 6,
  },
  callingToastText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },

  // Pinned Marquee
  pinnedBar: { backgroundColor: C.warnBg, paddingVertical: 6, paddingHorizontal: 8 },
  pinnedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginRight: 6,
    borderWidth: 1,
    borderColor: C.warnBorder,
    maxWidth: 240,
  },
  pinnedChipText: { color: C.warnText, fontSize: 11, fontWeight: '600' },

  // Messages Feed
  messagesFeed: { padding: Spacing.md, gap: 8 },
  bubble: {
    maxWidth: '82%',
    borderRadius: Radius.lg,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1,
  },
  bubbleMe: {
    alignSelf: 'flex-end',
    backgroundColor: C.primarySoft,
    borderColor: C.primaryBorder,
    borderBottomRightRadius: Radius.xs,
  },
  bubbleThem: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderColor: C.line,
    borderBottomLeftRadius: Radius.xs,
    ...Shadows.sm,
  },
  bubblePinned: {
    borderWidth: 1.5,
    borderColor: C.warn,
  },
  senderHandle: { color: C.primary, fontWeight: '800', fontSize: 11, marginBottom: 2 },
  translateTag: { color: C.primary, fontSize: 10, fontStyle: 'italic', marginTop: 2 },

  quoteBox: {
    backgroundColor: 'rgba(0, 0, 0, 0.05)',
    borderRadius: Radius.sm,
    padding: 6,
    marginBottom: 4,
    borderLeftWidth: 3,
    borderLeftColor: C.primary,
  },
  quoteText: { color: C.textSecondary, fontSize: 11 },

  eventCard: { backgroundColor: '#FFFFFF', borderRadius: Radius.md, padding: 8 },
  eventHeader: { flexDirection: 'row', alignItems: 'center' },
  eventTitle: { fontWeight: '800', color: C.ink, fontSize: 13 },
  eventDate: { color: C.muted, fontSize: 11.5, marginTop: 2 },
  eventRsvp: {
    backgroundColor: C.okBg,
    borderRadius: Radius.xs,
    paddingHorizontal: 6,
    paddingVertical: 2,
    alignSelf: 'flex-start',
    marginTop: 6,
  },
  eventRsvpText: { color: C.okText, fontSize: 10, fontWeight: '800' },

  voiceCard: { gap: 4 },
  voiceDuration: { fontWeight: '700', fontSize: 12.5, color: C.ink },
  voiceTranscript: { fontStyle: 'italic', color: C.muted, fontSize: 11.5, marginTop: 2 },

  viewOnceText: { color: C.primary, fontWeight: '700', fontSize: 12 },
  openedViewOnceText: { color: C.muted, fontStyle: 'italic', fontSize: 11.5 },

  metaFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginTop: 4,
  },
  metaTime: { fontSize: 10, color: C.muted },

  retryNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    backgroundColor: C.badBg,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.xs,
  },
  retryNoticeText: { color: C.badText, fontSize: 10.5, fontWeight: '700' },

  systemBanner: {
    alignSelf: 'center',
    backgroundColor: C.surfaceAlt,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  systemBannerText: { color: C.muted, fontSize: 11, fontWeight: '600' },

  // Menu
  bubbleMenu: {
    marginTop: 6,
    backgroundColor: '#FFFFFF',
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: C.line,
    ...Shadows.md,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: C.lineSubtle,
  },
  menuItemText: { fontSize: 12, fontWeight: '700', color: C.ink },

  // Floating indicator banners
  replyBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: C.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: C.primaryBorder,
  },
  replyToLabel: { fontSize: 11, color: C.primary, fontWeight: '800' },
  replyToContent: { fontSize: 12, color: C.textSecondary },

  typingIndicator: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  typingText: { color: C.primary, fontSize: 11, fontStyle: 'italic' },

  offlineIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.bad,
    paddingVertical: 4,
  },
  offlineText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },

  // Composer
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: C.line,
  },
  attachBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: C.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  composerInput: {
    flex: 1,
    backgroundColor: C.surfaceAlt,
    borderRadius: Radius.full,
    paddingHorizontal: 14,
    paddingVertical: 8,
    fontSize: 13.5,
    color: C.ink,
  },
  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: C.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.sm,
  },

  // Attachment Sheet
  attachmentSheet: {
    backgroundColor: '#FFFFFF',
    padding: Spacing.md,
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: C.line,
  },
  attachRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  attachIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  attachTitle: { fontSize: 13, fontWeight: '800', color: C.ink },
  attachSub: { fontSize: 11, color: C.muted },
});
