import { DMSans_400Regular } from '@expo-google-fonts/dm-sans/400Regular';
import { DMSans_500Medium } from '@expo-google-fonts/dm-sans/500Medium';
import { DMSans_600SemiBold } from '@expo-google-fonts/dm-sans/600SemiBold';
import { DMSans_700Bold } from '@expo-google-fonts/dm-sans/700Bold';
import { useFonts } from 'expo-font';
import { useKeepAwake } from 'expo-keep-awake';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AlarmOverlay } from '@/alarm/AlarmOverlay';
import { useAlarmNotifications } from '@/alarm/useAlarmNotifications';
import { useBleLifecycle } from '@/ble/useBleLifecycle';
import { colors } from '@/ui/theme';

void SplashScreen.preventAutoHideAsync();

/** The web keep-awake shim throws on unmount, and a browser tab stays awake anyway. */
function KeepScreenAwake() {
  if (Platform.OS === 'web') {
    return null;
  }
  return <NativeKeepAwake />;
}

function NativeKeepAwake() {
  useKeepAwake();
  return null;
}

export default function RootLayout() {
  useBleLifecycle();
  useAlarmNotifications();

  const [fontsLoaded, fontError] = useFonts({
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_600SemiBold,
    DMSans_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      void SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [fontError, fontsLoaded]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <KeepScreenAwake />
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
          animation: 'fade',
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="manage-likes"
          options={{
            presentation: 'modal',
            animation: 'slide_from_bottom',
          }}
        />
      </Stack>
      <AlarmOverlay />
    </SafeAreaProvider>
  );
}
