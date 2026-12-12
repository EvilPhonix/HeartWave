import type { AlarmItem } from '@/core/types';

export interface AlarmNotificationCopy {
  title: string;
  body: string;
}

/**
 * Notification text for an alarm that fires while the app is not in front.
 * It follows the same privacy rule as the in-app alarm: a one-sided admirer
 * never gets a name or a photo, a mutual match does.
 */
export function alarmNotificationCopy(
  alarm: Pick<AlarmItem, 'mutual' | 'displayName'>
): AlarmNotificationCopy {
  if (alarm.mutual) {
    const name = alarm.displayName?.trim() || 'Someone nearby';
    return {
      title: `${name} likes you too`,
      body: 'You both said yes. Open LoveAlarm while you are still close.',
    };
  }
  return {
    title: 'Someone nearby likes you',
    body: 'A secret admirer is close. Open LoveAlarm to answer while they are still nearby.',
  };
}
