import * as Notifications from 'expo-notifications';

// Lazily registered on first use so importing this module costs nothing
// at startup (no native bridge traffic until notifications are needed).
let handlerSet = false;
function ensureHandler() {
  if (handlerSet) return;
  handlerSet = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: false,
    }),
  });
}

export async function ensureNotifyPermission(): Promise<boolean> {
  ensureHandler();
  try {
    // Shape differs across expo-notifications versions ({ status } vs { granted }).
    const perms = (await Notifications.requestPermissionsAsync()) as unknown as {
      granted?: boolean;
      status?: string;
    };
    return perms.granted ?? perms.status === 'granted';
  } catch {
    return false;
  }
}

// Local notify for B2B events: quote approved, order synced, outbox flushed.
// Also mirrors into the on-device Notification Center so history survives
// on every platform (web local notifications may be blocked).
export async function notify(title: string, body: string) {
  try {
    const { useNotifyCenter } = require('../store/notifyCenter');
    const kind = /chat|message/i.test(`${title} ${body}`)
      ? 'chat'
      : /stock|low|alert/i.test(`${title} ${body}`)
        ? 'stock'
        : /order|sync|quote/i.test(`${title} ${body}`)
          ? 'order'
          : 'system';
    useNotifyCenter.getState().push({ title, body, kind });
  } catch {
    // store unavailable — continue to system notification
  }
  try {
    ensureHandler();
    await Notifications.scheduleNotificationAsync({ content: { title, body }, trigger: null });
  } catch {
    // Notifications unavailable on web/emulator — silent.
  }
}
