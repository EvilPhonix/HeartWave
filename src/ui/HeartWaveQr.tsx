import makeQr from 'qrcode-generator';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, radius } from '@/ui/theme';

interface HeartWaveQrProps {
  value: string;
  size?: number;
}

/**
 * Renders a HeartWave code as a scannable QR (byte mode, EC level M) with plain
 * Views, so it needs no native SVG or camera module. The surrounding white frame
 * gives scanners the quiet zone they expect.
 */
export function HeartWaveQr({ value, size = 212 }: HeartWaveQrProps) {
  const { count, modules } = useMemo(() => {
    const qr = makeQr(0, 'M');
    qr.addData(value);
    qr.make();
    const moduleCount = qr.getModuleCount();
    const dark: { row: number; col: number }[] = [];
    for (let row = 0; row < moduleCount; row += 1) {
      for (let col = 0; col < moduleCount; col += 1) {
        if (qr.isDark(row, col)) {
          dark.push({ row, col });
        }
      }
    }
    return { count: moduleCount, modules: dark };
  }, [value]);

  const pad = 14;
  const grid = size - pad * 2;
  const cell = grid / count;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`QR code for HeartWave code ${value}`}
      style={[styles.frame, { width: size, height: size, padding: pad }]}
    >
      <View style={{ width: grid, height: grid }}>
        {modules.map(({ row, col }) => (
          <View
            key={`${row}-${col}`}
            style={{
              position: 'absolute',
              left: col * cell,
              top: row * cell,
              width: cell + 0.5,
              height: cell + 0.5,
              backgroundColor: colors.text,
            }}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
