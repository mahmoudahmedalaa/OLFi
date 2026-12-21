import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { View, Text, Platform, StyleSheet, useWindowDimensions } from 'react-native';
import { BlurView } from 'expo-blur';
import { useTheme } from '@/lib/theme-context';
import { useLanguage } from '@/lib/language-context';
import { trackScreen } from '@/lib/analytics';

export default function TabLayout() {
  const { theme } = useTheme();
  const { t } = useLanguage();
  const { width } = useWindowDimensions();
  const active = theme.isDark ? '#89F1CE' : '#006451';
  const isWeb = Platform.OS === 'web';
  const isIos = Platform.OS === 'ios';
  const isMobileWeb = isWeb && width < 768;
  const tabStyle = (minWidth = 0) => ({
    flex: 1,
    minWidth,
    paddingHorizontal: 0,
    paddingBottom: isWeb && !isMobileWeb ? 4 : 0,
  });

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: active,
        tabBarInactiveTintColor: theme.isDark ? '#B2C7C5' : '#415553',
        tabBarStyle: {
          position: 'absolute',
          backgroundColor: isIos ? 'transparent' : theme.colors.card,
          borderTopColor: theme.colors.border,
          borderTopWidth: 0.5,
          height: isMobileWeb ? 78 : isWeb ? 96 : isIos ? 88 : 64,
          paddingBottom: isMobileWeb ? 10 : isWeb ? 28 : isIos ? 28 : 8,
          paddingTop: isMobileWeb ? 6 : 8,
          elevation: 0,
          shadowOpacity: 0,
        },
        tabBarLabelPosition: 'below-icon',
        tabBarLabel: ({ children, color }) => (
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={{ width: '100%', textAlign: 'center', fontSize: width < 360 ? 10 : 11, fontWeight: '600', color }}
          >
            {children}
          </Text>
        ),
        tabBarItemStyle: tabStyle(),
        tabBarBackground: isIos ? () => (
          <BlurView
            tint={theme.isDark ? "dark" : "light"}
            intensity={80}
            style={StyleSheet.absoluteFill}
          />
        ) : undefined,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          letterSpacing: 0,
        },
      }}
      screenListeners={{
        tabPress: (e) => {
          const tabName = e.target?.split('-')[0] || 'unknown';
          trackScreen(tabName);
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('tabs.dashboard'),
          tabBarItemStyle: tabStyle(72),
          tabBarIcon: ({ color, focused }) => (
            <View style={{ alignItems: 'center' }}>
              {focused && (
                <View
                  style={{
                    position: 'absolute',
                    top: -8,
                    width: 24,
                    height: 3,
                    borderRadius: 2,
                    backgroundColor: active,
                  }}
                />
              )}
              <Ionicons
                name={focused ? 'grid' : 'grid-outline'}
                size={22}
                color={color}
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="loans"
        options={{
          title: t('tabs.debts'),
          tabBarIcon: ({ color, focused }) => (
            <View style={{ alignItems: 'center' }}>
              {focused && (
                <View
                  style={{
                    position: 'absolute',
                    top: -8,
                    width: 24,
                    height: 3,
                    borderRadius: 2,
                    backgroundColor: active,
                  }}
                />
              )}
              <Ionicons
                name={focused ? 'wallet' : 'wallet-outline'}
                size={22}
                color={color}
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="offers"
        options={{
          title: t('tabs.offers'),
          tabBarIcon: ({ color, focused }) => (
            <View style={{ alignItems: 'center' }}>
              {focused && (
                <View
                  style={{
                    position: 'absolute',
                    top: -8,
                    width: 24,
                    height: 3,
                    borderRadius: 2,
                    backgroundColor: active,
                  }}
                />
              )}
              <Ionicons
                name={focused ? 'swap-horizontal' : 'swap-horizontal-outline'}
                size={22}
                color={color}
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="applications"
        options={{
          title: t('tabs.applications') || 'Applications',
          tabBarItemStyle: tabStyle(82),
          tabBarIcon: ({ color, focused }) => (
            <View style={{ alignItems: 'center' }}>
              {focused && (
                <View
                  style={{
                    position: 'absolute',
                    top: -8,
                    width: 24,
                    height: 3,
                    borderRadius: 2,
                    backgroundColor: active,
                  }}
                />
              )}
              <Ionicons
                name={focused ? 'document-text' : 'document-text-outline'}
                size={22}
                color={color}
              />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t('tabs.profile'),
          tabBarIcon: ({ color, focused }) => (
            <View style={{ alignItems: 'center' }}>
              {focused && (
                <View
                  style={{
                    position: 'absolute',
                    top: -8,
                    width: 24,
                    height: 3,
                    borderRadius: 2,
                    backgroundColor: active,
                  }}
                />
              )}
              <Ionicons
                name={focused ? 'person' : 'person-outline'}
                size={22}
                color={color}
              />
            </View>
          ),
        }}
      />
    </Tabs>
  );
}
