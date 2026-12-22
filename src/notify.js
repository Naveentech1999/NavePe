// Device notifications for the 6 PM update. Best-effort: the app has to be open,
// or recently open, on this device. Nothing is sent from a server.
export const notifySupported = 'Notification' in window && 'serviceWorker' in navigator;
export const notifyPermission = () => (notifySupported ? Notification.permission : 'unsupported');

export async function requestNotifyPermission() {
  if (!notifySupported) return 'unsupported';
  return Notification.requestPermission();
}

export async function registerNotifier() {
  if (!notifySupported) return;
  try { await navigator.serviceWorker.register('/sw.js'); } catch {}
}

export async function notify(title, body) {
  if (!notifySupported || Notification.permission !== 'granted') return;
  try {
    const reg = await navigator.serviceWorker.ready;
    await reg.showNotification(title, { body, icon: '/icon-192.png', badge: '/icon-192.png', tag: 'navepe-update' });
  } catch {}
}
