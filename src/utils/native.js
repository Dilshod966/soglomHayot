// Capacitor native helpers. All calls are safe in browser — they no-op if
// the @capacitor/* packages or native runtime are unavailable.

let _initted = false;

export async function initNative() {
  if (_initted) return;
  _initted = true;

  // Dynamic imports so the web build keeps working even before
  // capacitor packages are installed.
  let Capacitor;
  try {
    const core = await import('@capacitor/core');
    Capacitor = core.Capacitor;
  } catch {
    return; // not in capacitor environment
  }
  if (!Capacitor?.isNativePlatform?.()) return;

  try {
    const { StatusBar, Style } = await import('@capacitor/status-bar');
    await StatusBar.setStyle({ style: Style.Dark });
    await StatusBar.setBackgroundColor({ color: '#0f172a' });
  } catch {}

  try {
    const { SplashScreen } = await import('@capacitor/splash-screen');
    setTimeout(() => SplashScreen.hide().catch(() => {}), 800);
  } catch {}

  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    const perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') {
      await LocalNotifications.requestPermissions();
    }
  } catch {}
}

// Ilova fonga o'tib qaytganda (resume) callback chaqiriladi. Browserda no-op.
// Tozalash funksiyasini qaytaradi.
export function onAppResume(cb) {
  let remove = () => {};
  (async () => {
    try {
      const { App } = await import('@capacitor/app');
      const handle = await App.addListener('resume', cb);
      remove = () => handle.remove();
    } catch {}
  })();
  return () => remove();
}

// Schedule a local notification at the given Date for the workout reminder.
export async function scheduleWorkoutNotification(at, body) {
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    await LocalNotifications.schedule({
      notifications: [{
        id: Math.floor(at.getTime() / 1000) % 2147483647,
        title: "Mashg'ulot vaqti!",
        body: body || 'Sport markaziga keling',
        schedule: { at },
        sound: null,
        smallIcon: 'ic_stat_icon_config_sample',
      }],
    });
  } catch {}
}

export async function cancelAllNotifications() {
  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    const pending = await LocalNotifications.getPending();
    if (pending.notifications.length) {
      await LocalNotifications.cancel({ notifications: pending.notifications });
    }
  } catch {}
}
