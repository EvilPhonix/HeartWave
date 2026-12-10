import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { Platform, StyleSheet, type ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useNow } from '@/hooks/useNow';
import { useLiveIncomingCount } from '@/store/useSelectors';
import { colors, fonts } from '@/ui/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

export const unstable_settings = {
  anchor: 'nearby',
};

function tabIcon(name: IconName, focusedName: IconName) {
  function TabBarIcon({
    color,
    focused,
    size,
  }: {
    color: ColorValue;
    focused: boolean;
    size: number;
  }) {
    return (
      <Ionicons
        name={focused ? focusedName : name}
        size={size}
        color={typeof color === 'string' ? color : colors.textDim}
      />
    );
  }
  TabBarIcon.displayName = `TabBarIcon(${name})`;
  return TabBarIcon;
}

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const now = useNow(10_000);
  const incomingCount = useLiveIncomingCount(now);

  return (
    <Tabs
      backBehavior="initialRoute"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.rose,
        tabBarInactiveTintColor: colors.textDim,
        tabBarHideOnKeyboard: true,
        tabBarStyle: [
          styles.tabBar,
          {
            height: 58 + insets.bottom,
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
          tabBarIcon: tabIcon('heart-circle-outline', 'heart-circle'),
        }}
      />
      <Tabs.Screen
        name="likes"
        options={{
          title: 'Likes',
          tabBarIcon: tabIcon('heart-outline', 'heart'),
          tabBarBadge: incomingCount > 0 ? incomingCount : undefined,
          tabBarBadgeStyle: styles.badge,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'You',
          tabBarIcon: tabIcon('person-outline', 'person'),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarIcon: tabIcon('options-outline', 'options'),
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
        shadowColor: '#5A2A38',
        shadowOpacity: 0.06,
        shadowRadius: 14,
        shadowOffset: { width: 0, height: -4 },
      },
      default: {},
    }),
  },
  tabLabel: {
    fontFamily: fonts.bodySemi,
    fontSize: 10.5,
    letterSpacing: 0.2,
  },
  tabItem: {
    paddingTop: 2,
  },
  badge: {
    backgroundColor: colors.rose,
    color: colors.white,
    fontFamily: fonts.bodyBold,
    fontSize: 9,
    minWidth: 16,
    height: 16,
    lineHeight: 15,
  },
});
