import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNetwork } from './network';

export type MsgKind = 'text' | 'voice' | 'image' | 'event' | 'system';
// Messenger-style lifecycle: queued (offline) -> sending -> sent -> delivered -> read; failed = retryable.
export type Ticks = 'queued' | 'sending' | 'sent' | 'delivered' | 'read' | 'failed';

export type ChatMsg = {
  id: string;
  from: 'me' | 'vendor';
  senderName?: string;
  text: string;
  at: string;
  editedAt?: string;
  replyToId?: string;
  kind: MsgKind;
  ticks: Ticks;
  durationSec?: number;
  transcript?: string;
  viewOnce?: boolean;
  viewed?: boolean;
  event?: { title: string; date: string; location?: string };
};

export type ThreadKind = 'direct' | 'group' | 'self' | 'broadcast';
export type Thread = {
  id: string;
  title: string;
  kind: ThreadKind;
  username?: string; // privacy: expose @handle, never phone numbers
  members?: string[];
  orderId?: string;
  locked?: boolean;
  unread: number;
  pinnedIds: string[];
  lastAt: string;
  messages: ChatMsg[];
};

const KEY = 'b2b-chat-v2';
const OLD_KEY = 'b2b-chat-v1';
const PIN_KEY = 'b2b-chat-pin';

const VENDOR_REPLIES = [
  'Thanks — confirming stock and lead time now.',
  'Noted. Our dispatcher will update the delivery slot today.',
  'We can hold that price for 7 days on this volume.',
  'Sending batch certificate + delivery note shortly.',
];

// Demo EN<->SW glossary for in-chat translation (prod: ACL MT engine).
const GLOSSARY: [RegExp, string][] = [
  [/\bprice\b/gi, 'bei'],
  [/\border\b/gi, 'oda'],
  [/\bdelivery\b/gi, 'uwasilishaji'],
  [/\bstock\b/gi, 'akiba'],
  [/\btomorrow\b/gi, 'kesho'],
  [/\bthank you\b/gi, 'asante'],
  [/\bquantity\b/gi, 'idadi'],
];
export function mockTranslate(text: string, to: 'sw' | 'en'): string {
  if (to === 'sw') {
    let out = text;
    for (const [re, sw] of GLOSSARY) out = out.replace(re, sw);
    return out;
  }
  return text; // en = source of truth in demo
}

export const EDIT_WINDOW_MS = 15 * 60 * 1000;
export const MAX_PINS = 3;

type ChatState = {
  threads: Thread[];
  chatPin: string | null;
  unlocked: string[]; // thread ids unlocked this session
  typing: Record<string, boolean>; // threadId -> vendor typing indicator
  load: () => Promise<void>;
  ensureThread: (id: string, title: string, orderId?: string) => Thread;
  send: (threadId: string, text: string, opts?: { replyToId?: string; kind?: MsgKind; viewOnce?: boolean; transcript?: string; durationSec?: number }) => Promise<void>;
  retryMessage: (threadId: string, msgId: string) => Promise<void>;
  flushQueue: () => Promise<{ synced: number }>;
  setTyping: (threadId: string, v: boolean) => void;
  deliver: (threadId: string, msgId: string, t: Thread) => Promise<void>;
  editMessage: (threadId: string, msgId: string, text: string) => void;
  deleteMessage: (threadId: string, msgId: string) => void;
  togglePin: (threadId: string, msgId: string) => void;
  markRead: (threadId: string) => void;
  openViewOnce: (threadId: string, msgId: string) => void;
  createGroup: (title: string, members: string[]) => Thread;
  addEvent: (threadId: string, event: { title: string; date: string; location?: string }) => void;
  setChatPin: (pin: string | null) => Promise<void>;
  unlockThread: (threadId: string, pin: string) => boolean;
  lockThread: (threadId: string, locked: boolean) => void;
};

// On-device budget: chat history is the largest AsyncStorage consumer.
// Caps keep worst-case usage under ~2MB on low-end devices.
export const MAX_THREADS = 30;
export const MAX_MESSAGES_PER_THREAD = 200;

function hasPendingOutbound(t: Thread): boolean {
  return t.messages.some((m) => m.from === 'me' && (m.ticks === 'queued' || m.ticks === 'sending' || m.ticks === 'failed'));
}

function trimThreads(threads: Thread[]): Thread[] {
  const trimmed = threads.map((t) => {
    if (t.messages.length <= MAX_MESSAGES_PER_THREAD) return t;
    const kept = t.messages.slice(-MAX_MESSAGES_PER_THREAD);
    const keptIds = new Set(kept.map((m) => m.id));
    return { ...t, messages: kept, pinnedIds: t.pinnedIds.filter((id) => keptIds.has(id)) };
  });
  if (trimmed.length <= MAX_THREADS) return trimmed;
  // Drop oldest quiet threads first; locked / unsent-message threads are protected.
  const protectedIds = new Set(trimmed.filter((t) => t.locked || hasPendingOutbound(t)).map((t) => t.id));
  const oldestFirst = [...trimmed].sort((a, b) => +new Date(a.lastAt) - +new Date(b.lastAt));
  const dropCount = trimmed.length - MAX_THREADS;
  const dropIds = new Set(oldestFirst.filter((t) => !protectedIds.has(t.id)).slice(0, dropCount).map((t) => t.id));
  let result = trimmed.filter((t) => !dropIds.has(t.id));
  // If protected threads alone exceed the cap, keep the newest ones.
  if (result.length > MAX_THREADS) {
    const keep = new Set(
      [...result].sort((a, b) => +new Date(b.lastAt) - +new Date(a.lastAt)).slice(0, MAX_THREADS).map((t) => t.id)
    );
    result = result.filter((t) => keep.has(t.id));
  }
  return result;
}

function persist(threads: Thread[]) {
  AsyncStorage.setItem(KEY, JSON.stringify(trimThreads(threads))).catch(() => {});
}

function seed(): Thread[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'self-notes', title: 'Message Yourself', kind: 'self', username: '@eliabdev',
      unread: 0, pinnedIds: [], lastAt: now,
      messages: [{ id: 'self-m0', from: 'me', text: '📝 Drafts, links and reminders live here.', at: now, kind: 'text', ticks: 'read' }],
    },
    {
      id: 'group-agri', title: 'Agri Suppliers', kind: 'group', members: ['@agriwholesale', '@bulkfoods', '@graindirect'],
      unread: 1, pinnedIds: [], lastAt: now,
      messages: [
        { id: 'g-m0', from: 'vendor', senderName: '@agriwholesale', text: '📌 Price list v12 pinned — valid 7 days.', at: now, kind: 'text', ticks: 'read' },
        { id: 'g-m1', from: 'vendor', senderName: '@bulkfoods', text: 'Dock slots open Thursday — book early.', at: now, kind: 'text', ticks: 'read' },
      ],
    },
    {
      id: 'broadcast-dock', title: 'Dock Announcements', kind: 'broadcast', unread: 0, pinnedIds: [], lastAt: now,
      messages: [{ id: 'b-m0', from: 'vendor', senderName: 'System', text: '📢 Friday receiving closes 15:00. Bring PO printout.', at: now, kind: 'text', ticks: 'read' }],
    },
  ];
}

export const useChat = create<ChatState>((set, get) => ({
  threads: [],
  chatPin: null,
  unlocked: [],
  typing: {},

  load: async () => {
    const [raw, old, pin] = await Promise.all([
      AsyncStorage.getItem(KEY).catch(() => null),
      AsyncStorage.getItem(OLD_KEY).catch(() => null),
      AsyncStorage.getItem(PIN_KEY).catch(() => null),
    ]);
    if (pin) set({ chatPin: pin });
    if (raw) { set({ threads: trimThreads(JSON.parse(raw)) }); return; }
    // Migrate v1 threads into v2 shape.
    if (old) {
      try {
        const v1 = JSON.parse(old) as { id: string; title: string; orderId?: string; messages: { id: string; from: 'me' | 'vendor'; text: string; at: string }[] }[];
        const migrated: Thread[] = v1.map((t) => ({
          id: t.id, title: t.title, kind: 'direct' as ThreadKind, orderId: t.orderId,
          username: '@' + t.title.toLowerCase().replace(/[^a-z0-9]+/g, ''),
          unread: 0, pinnedIds: [], lastAt: t.messages[t.messages.length - 1]?.at ?? new Date().toISOString(),
          messages: t.messages.map((m) => ({ ...m, kind: 'text' as MsgKind, ticks: 'read' as Ticks })),
        }));
        set({ threads: trimThreads([...seed(), ...migrated]) });
        persist(get().threads);
        return;
      } catch { /* fall through to seed */ }
    }
    const s = seed();
    set({ threads: s });
    persist(s);
  },

  ensureThread: (id, title, orderId) => {
    const found = get().threads.find((t) => t.id === id);
    if (found) return found;
    const t: Thread = {
      id, title, kind: 'direct', orderId,
      username: '@' + title.toLowerCase().replace(/[^a-z0-9]+/g, ''),
      unread: 0, pinnedIds: [], lastAt: new Date().toISOString(),
      messages: [{ id: `${id}-m0`, from: 'vendor', senderName: title, text: `Hi — ${title} support here. How can we help?`, at: new Date().toISOString(), kind: 'text', ticks: 'read' }],
    };
    const next = [...get().threads, t];
    set({ threads: next });
    persist(next);
    return t;
  },

  send: async (threadId, text, opts) => {
    const t = get().threads.find((x) => x.id === threadId);
    if (!t) return;
    // Messenger rule: composer always works locally; network decides the tick.
    const online = useNetwork.getState().isConnected !== false;
    const msg: ChatMsg = {
      id: `${Date.now()}`, from: 'me', text,
      at: new Date().toISOString(), kind: opts?.kind ?? 'text',
      ticks: t.kind === 'self' ? 'read' : online ? 'sending' : 'queued',
      replyToId: opts?.replyToId,
      viewOnce: opts?.viewOnce, transcript: opts?.transcript, durationSec: opts?.durationSec,
    };
    let next = get().threads.map((x) => (x.id === threadId ? { ...x, messages: [...x.messages, msg], lastAt: msg.at } : x));
    set({ threads: next });
    persist(next);
    if (t.kind === 'self' || t.kind === 'broadcast') return;
    if (!online) return; // stays queued; flushQueue() picks it up on reconnect
    get().deliver(threadId, msg.id, t);
  },

  // Internal: online progression sending -> sent -> delivered -> (typing) -> read + reply.
  deliver: async (threadId, msgId, t) => {
    const mark = (ticks: Ticks) => {
      const cur = get().threads.map((x) => (x.id === threadId
        ? { ...x, messages: x.messages.map((m) => (m.id === msgId ? { ...m, ticks } : m)) } : x));
      set({ threads: cur });
      persist(cur);
    };
    // Simulate POST /chat/send (prod: axios via ACL, throws offline).
    try {
      await new Promise((res) => setTimeout(res, 350));
      if (useNetwork.getState().isConnected === false) throw new Error('offline');
      mark('sent');
      await new Promise((res) => setTimeout(res, 450));
      mark('delivered');
    } catch {
      mark('failed');
      return;
    }
    const msg = get().threads.find((x) => x.id === threadId)?.messages.find((m) => m.id === msgId);
    if (!msg || msg.viewOnce) return;
    // typing indicator, then vendor reply marks original read.
    set({ typing: { ...get().typing, [threadId]: true } });
    setTimeout(() => {
      set({ typing: { ...get().typing, [threadId]: false } });
      const thread = get().threads.find((x) => x.id === threadId);
      if (!thread) return;
      const reply: ChatMsg = {
        id: `${Date.now()}-r`, from: 'vendor',
        senderName: thread.kind === 'group' ? thread.members?.[Math.floor(Math.random() * (thread.members?.length ?? 1))] : thread.title,
        text: VENDOR_REPLIES[Math.floor(Math.random() * VENDOR_REPLIES.length)],
        at: new Date().toISOString(), kind: 'text', ticks: 'read',
      };
      const cur = get().threads.map((x) => (x.id === threadId
        ? {
            ...x,
            messages: [
              ...x.messages.map((m) => (m.id === msgId ? { ...m, ticks: 'read' as Ticks } : m)),
              reply,
            ],
            unread: x.unread + 1, lastAt: reply.at,
          } : x));
      set({ threads: cur });
      persist(cur);
    }, 1400);
  },

  retryMessage: async (threadId, msgId) => {
    const t = get().threads.find((x) => x.id === threadId);
    if (!t) return;
    const m = t.messages.find((x) => x.id === msgId);
    if (!m || m.from !== 'me') return;
    const next = get().threads.map((x) => (x.id === threadId
      ? { ...x, messages: x.messages.map((y) => (y.id === msgId ? { ...y, ticks: 'sending' as Ticks } : y)) } : x));
    set({ threads: next });
    persist(next);
    get().deliver(threadId, msgId, t);
  },

  // Called on reconnect (App NetInfo listener): pushes every queued/failed message.
  flushQueue: async () => {
    if (useNetwork.getState().isConnected === false) return { synced: 0 };
    let synced = 0;
    for (const t of get().threads) {
      const pending = t.messages.filter((m) => m.from === 'me' && (m.ticks === 'queued' || m.ticks === 'failed'));
      for (const m of pending) {
        synced++;
        await get().deliver(t.id, m.id, t);
      }
    }
    return { synced };
  },

  setTyping: (threadId, v) => set({ typing: { ...get().typing, [threadId]: v } }),

  editMessage: (threadId, msgId, text) => {
    const next = get().threads.map((t) => {
      if (t.id !== threadId) return t;
      return {
        ...t,
        messages: t.messages.map((m) => {
          if (m.id !== msgId || m.from !== 'me') return m;
          if (Date.now() - new Date(m.at).getTime() > EDIT_WINDOW_MS) return m; // window expired
          return { ...m, text, editedAt: new Date().toISOString() };
        }),
      };
    });
    set({ threads: next });
    persist(next);
  },

  deleteMessage: (threadId, msgId) => {
    const next = get().threads.map((t) => (t.id === threadId
      ? { ...t, messages: t.messages.filter((m) => m.id !== msgId), pinnedIds: t.pinnedIds.filter((p) => p !== msgId) } : t));
    set({ threads: next });
    persist(next);
  },

  togglePin: (threadId, msgId) => {
    const next = get().threads.map((t) => {
      if (t.id !== threadId) return t;
      const has = t.pinnedIds.includes(msgId);
      if (has) return { ...t, pinnedIds: t.pinnedIds.filter((p) => p !== msgId) };
      if (t.pinnedIds.length >= MAX_PINS) return t;
      return { ...t, pinnedIds: [...t.pinnedIds, msgId] };
    });
    set({ threads: next });
    persist(next);
  },

  markRead: (threadId) => {
    const next = get().threads.map((t) => (t.id === threadId ? { ...t, unread: 0 } : t));
    set({ threads: next });
    persist(next);
  },

  openViewOnce: (threadId, msgId) => {
    const next = get().threads.map((t) => (t.id === threadId
      ? { ...t, messages: t.messages.map((m) => (m.id === msgId ? { ...m, viewed: true } : m)) } : t));
    set({ threads: next });
    persist(next);
  },

  createGroup: (title, members) => {
    const t: Thread = {
      id: `group-${Date.now()}`, title, kind: 'group', members,
      unread: 0, pinnedIds: [], lastAt: new Date().toISOString(),
      messages: [{ id: `gm-${Date.now()}`, from: 'vendor', senderName: 'System', text: `Group "${title}" created with ${members.join(', ')}`, at: new Date().toISOString(), kind: 'system', ticks: 'read' }],
    };
    const next = [...get().threads, t];
    set({ threads: next });
    persist(next);
    return t;
  },

  addEvent: (threadId, event) => {
    const msg: ChatMsg = {
      id: `${Date.now()}-ev`, from: 'me', text: `📅 ${event.title} • ${event.date}${event.location ? ` @ ${event.location}` : ''}`,
      at: new Date().toISOString(), kind: 'event', ticks: 'sent', event,
    };
    const next = get().threads.map((t) => (t.id === threadId ? { ...t, messages: [...t.messages, msg], lastAt: msg.at } : t));
    set({ threads: next });
    persist(next);
  },

  setChatPin: async (pin) => {
    set({ chatPin: pin, unlocked: [] });
    if (pin) await AsyncStorage.setItem(PIN_KEY, pin).catch(() => {});
    else await AsyncStorage.removeItem(PIN_KEY).catch(() => {});
  },

  unlockThread: (threadId, pin) => {
    if (get().chatPin !== pin) return false;
    set({ unlocked: [...get().unlocked, threadId] });
    return true;
  },

  lockThread: (threadId, locked) => {
    const next = get().threads.map((t) => (t.id === threadId ? { ...t, locked } : t));
    set({ threads: next });
    persist(next);
    if (!locked) set({ unlocked: get().unlocked.filter((u) => u !== threadId) });
  },
}));
