import Ionicons from '@expo/vector-icons/Ionicons';
import { Redirect, Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { Platform, StyleSheet, View, type ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useStoreHydrated } from '@/hooks/useStoreHydrated';
import { useAppStore } from '@/store/appStore';
import { useUnseenIncomingCount } from '@/store/useSelectors';
import { colors, fonts } from '@/ui/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

export const unstable_settings = {
  anchor: 'nearby',
};

function TabIcon({
  color,
  focused,
  size,
  name,
  focusedName,
  dot = false,
}: {
  color: ColorValue;
  focused: boolean;
  size: number;
  name: IconName;
  focusedName: IconName;
  dot?: boolean;
}) {
  return (
    <View style={[styles.tabIcon, focused && styles.tabIconFocused]}>
      <Ionicons
        name={focused ? focusedName : name}
        size={size}
        color={typeof color === 'string' ? color : colors.textMuted}
      />
      {dot ? (
        <View
          style={styles.tabDot}
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no"
        />
      ) : null}
    </View>
  );
}

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const hydrated = useStoreHydrated();
  const profile = useAppStore((state) => state.profile);
  const unseenCount = useUnseenIncomingCount();

  if (!hydrated) {
    return null;
  }

  if (!profile) {
    return <Redirect href="/onboarding" />;
  }

  return (
    <Tabs
      backBehavior="initialRoute"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primaryBright,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarHideOnKeyboard: true,
        tabBarStyle: [
          styles.tabBar,
          {
            height: 64 + insets.bottom,
            paddingBottom: Math.max(insets.bottom, 8),
          },
        ],
        tabBarLabelStyle: styles.tabLabel,
        tabBarItemStyle: styles.tabItem,
      }}
    >
      <Tabs.Screen
        name="nearby"
        options={{
          title: 'Nearby',
          tabBarIcon: (props) => (
            <TabIcon {...props} name="radio-outline" focusedName="radio" />
          ),
        }}
      />
      <Tabs.Screen
        name="admirers"
        options={{
          title: 'Admirers',
          tabBarAccessibilityLabel:
            unseenCount > 0
              ? `Admirers, ${unseenCount} unseen ${unseenCount === 1 ? 'like' : 'likes'}`
              : 'Admirers',
          tabBarIcon: (props) => (
            <TabIcon
              {...props}
              name="heart-outline"
              focusedName="heart"
              dot={unseenCount > 0}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: (props) => (
            <TabIcon {...props} name="person-outline" focusedName="person" />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarIcon: (props) => (
            <TabIcon {...props} name="settings-outline" focusedName="settings" />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 7,
    elevation: 0,
    ...Platform.select({
      ios: {
        shadowColor: '#8A4A5E',
        shadowOpacity: 0.14,
        shadowRadius: 18,
        shadowOffset: { width: 0, height: -4 },
      },
      android: { elevation: 8 },
      web: { boxShadow: '0 -6px 24px rgba(138, 74, 94, 0.10)' },
      default: {},
    }),
  },
  tabLabel: {
    fontFamily: fonts.bodySemi,
    fontSize: 11.5,
    letterSpacing: 0.1,
  },
  tabItem: {
    paddingTop: 2,
  },
  tabIcon: {
    width: 38,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabIconFocused: {
    backgroundColor: colors.primarySoft,
  },
  tabDot: {
    position: 'absolute',
    top: -1,
    right: 2,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.primary,
    borderWidth: 1.5,
    borderColor: colors.surface,
  },
});
