import { describe, expect, it } from 'vitest';

import { alarmNotificationCopy } from '@/alarm/notificationContent';

describe('alarm notification copy', () => {
  it('never names a one-sided admirer', () => {
    const copy = alarmNotificationCopy({ mutual: false, displayName: 'Mina Park' });
    expect(copy.title).toBe('Someone nearby likes you');
    expect(copy.body).not.toContain('Mina');
  });

  it('names a mutual match', () => {
    const copy = alarmNotificationCopy({ mutual: true, displayName: 'Mina Park' });
    expect(copy.title).toBe('Mina Park likes you too');
  });

  it('falls back when a mutual profile has no name yet', () => {
    expect(alarmNotificationCopy({ mutual: true, displayName: null }).title).toBe(
      'Someone nearby likes you too'
    );
    expect(alarmNotificationCopy({ mutual: true, displayName: '   ' }).title).toBe(
      'Someone nearby likes you too'
    );
  });
});
