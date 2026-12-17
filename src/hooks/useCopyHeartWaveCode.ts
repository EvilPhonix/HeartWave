import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';

/** Copies a HeartWave code to the clipboard and resets its "Copied" state. */
export function useCopyHeartWaveCode(code: string | null): {
  copied: boolean;
  copy: () => Promise<void>;
} {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) {
      return;
    }
    const timer = setTimeout(() => setCopied(false), 1800);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    if (!code) {
      return;
    }
    try {
      await Clipboard.setStringAsync(code);
      setCopied(true);
      void Haptics.selectionAsync().catch(() => undefined);
    } catch {
      // Clipboard access can be blocked by the OS; the code stays readable on screen.
    }
  };

  return { copied, copy };
}
