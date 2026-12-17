import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/**
 * Tracks the system "reduce motion" accessibility setting.
 *
 * Animated components read this and swap scale/pulse motion for a simple,
 * low-amplitude opacity fade (or no motion at all) when it is on.
 */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    let active = true;

    if (typeof AccessibilityInfo.isReduceMotionEnabled === 'function') {
      AccessibilityInfo.isReduceMotionEnabled()
        .then((enabled) => {
          if (active) {
            setReduced(enabled);
          }
        })
        .catch(() => undefined);
    }

    const subscription = AccessibilityInfo.addEventListener?.(
      'reduceMotionChanged',
      (enabled: boolean) => {
        if (active) {
          setReduced(enabled);
        }
      }
    );

    return () => {
      active = false;
      subscription?.remove();
    };
  }, []);

  return reduced;
}
