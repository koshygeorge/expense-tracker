import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { colors } from './theme/theme';
import { useStore } from './state/store';
import { configureGoogle } from './sync/cloudSync';
import { createInactivityWatcher, enableScreenProtection, watchAutoLock } from './security/deviceGuard';
import { RecoveryCodeScreen, UnlockScreen, WelcomeScreen } from './screens/AuthScreens';
import { HomeScreen, InsightsScreen, PlanScreen, SettingsScreen, SpendScreen } from './screens/MainScreens';

// Public OAuth web client id from your Firebase console (not a secret). See README > Firebase setup.
const GOOGLE_WEB_CLIENT_ID = '764219274500-t5v1m6p3bqsl5ittdmuugi1qb8gpn2ku.apps.googleusercontent.com';

const Tab = createBottomTabNavigator();
const icon = (g: string) => ({ color }: { color: string }) => <Text style={{ color, fontSize: 20 }}>{g}</Text>;

const theme = { ...DarkTheme, colors: { ...DarkTheme.colors, background: colors.bg, card: colors.surface, border: colors.border, primary: colors.mint } };

export default function App() {
  const { phase, boot, lockApp } = useStore();
  const touchRef = useRef<() => void>(() => undefined);

  useEffect(() => {
    configureGoogle(GOOGLE_WEB_CLIENT_ID);
    void enableScreenProtection(); // blocks screenshots and hides content in the app switcher
    void boot();
  }, [boot]);

  useEffect(() => {
    if (phase !== 'ready') return undefined;
    const stopBg = watchAutoLock(lockApp);
    const fg = createInactivityWatcher(lockApp);
    touchRef.current = fg.touch;
    return () => {
      stopBg();
      fg.stop();
      touchRef.current = () => undefined;
    };
  }, [phase, lockApp]);

  let body: React.ReactNode;
  if (phase === 'loading') body = <View style={{ flex: 1, backgroundColor: colors.bg, justifyContent: 'center' }}><ActivityIndicator color={colors.mint} size="large" /></View>;
  else if (phase === 'welcome' || phase === 'restore') body = <WelcomeScreen />;
  else if (phase === 'recoveryCode') body = <RecoveryCodeScreen />;
  else if (phase === 'unlock') body = <UnlockScreen />;
  else body = (
    <NavigationContainer theme={theme}>
      <Tab.Navigator screenOptions={{
        headerShown: false, tabBarActiveTintColor: colors.mint, tabBarInactiveTintColor: colors.textDim,
        tabBarStyle: { height: 64, paddingBottom: 8, paddingTop: 6 }, tabBarLabelStyle: { fontSize: 12 }
      }}>
        <Tab.Screen name="Home" component={HomeScreen} options={{ tabBarIcon: icon('🏠') }} />
        <Tab.Screen name="Plan" component={PlanScreen} options={{ tabBarIcon: icon('📋') }} />
        <Tab.Screen name="Spend" component={SpendScreen} options={{ tabBarIcon: icon('🛒') }} />
        <Tab.Screen name="Spikes" component={InsightsScreen} options={{ tabBarIcon: icon('📈') }} />
        <Tab.Screen name="Settings" component={SettingsScreen} options={{ tabBarIcon: icon('⚙️') }} />
      </Tab.Navigator>
    </NavigationContainer>
  );
  return (
    <SafeAreaProvider>
      <View style={{ flex: 1 }} onStartShouldSetResponderCapture={() => { touchRef.current(); return false; }}>
        {body}
      </View>
    </SafeAreaProvider>
  );
}
