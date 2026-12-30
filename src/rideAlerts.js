// Alerts are delivered while the driver screen is polling for requests.
export function alertPermission() {
  return typeof window !== 'undefined' && 'Notification' in window
    ? Notification.permission
    : 'unsupported';
}

export async function enableRideAlerts() {
  if (alertPermission() === 'unsupported') return 'unsupported';
  return Notification.requestPermission();
}

async function notificationWorker() {
  const base = new URL(import.meta.env.BASE_URL, window.location.origin);
  const script = new URL('ride-notifications-sw.js', base);
  const scope = new URL('ride-alerts/', base);
  const registration = await navigator.serviceWorker.register(script.href, { scope: scope.href });
  if (registration.active) return registration;
  const worker = registration.installing || registration.waiting;
  if (!worker) throw new Error('Notification worker unavailable');
  await new Promise((resolve, reject) => {
    function changed() {
      if (worker.state === 'activated') {
        worker.removeEventListener('statechange', changed);
        resolve();
      } else if (worker.state === 'redundant') {
        worker.removeEventListener('statechange', changed);
        reject(new Error('Notification worker unavailable'));
      }
    }
    worker.addEventListener('statechange', changed);
    changed();
  });
  return registration;
}

export async function notifyDriver() {
  if (alertPermission() !== 'granted') return;
  const options = { body: 'Open SmartRide to review the incoming demo ride.', tag: 'smartride-demo-request' };
  if ('serviceWorker' in navigator) {
    try {
      const registration = await notificationWorker();
      await registration.showNotification('SmartRide ride request', options);
      return;
    } catch {
      // Some browsers only support the Notification constructor.
    }
  }
  new Notification('SmartRide ride request', options);
}
