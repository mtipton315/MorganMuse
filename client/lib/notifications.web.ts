export async function requestNotificationPermissions(): Promise<boolean> {
  return false;
}

export async function scheduleNotification(_options: {
  title: string;
  body: string;
  hour: number;
  minute: number;
  identifier?: string;
}): Promise<string | null> {
  return null;
}

export async function cancelNotification(_identifier: string): Promise<void> {}

export async function cancelAllNotifications(): Promise<void> {}

export function setupNotificationHandler(): void {}
