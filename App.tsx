import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  Nunito_400Regular,
  Nunito_500Medium,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/nunito';
import { BottomNav } from './src/components/BottomNav';
import { AppProvider, useApp } from './src/context/AppContext';
import { AuthScreen } from './src/screens/AuthScreen';
import { ChatScreen } from './src/screens/ChatScreen';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { MoneyScreen } from './src/screens/MoneyScreen';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import { PlanScreen } from './src/screens/PlanScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { SplashScreen } from './src/screens/SplashScreen';
import { COLORS } from './src/theme';

const AppRouter: React.FC = () => {
  const { ready, stage, activeTab, setActiveTab } = useApp();

  if (!ready) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={COLORS.teal} />
      </View>
    );
  }

  if (stage === 'splash') return <SplashScreen />;
  if (stage === 'auth') return <AuthScreen />;
  if (stage === 'onboarding') return <OnboardingScreen />;

  return (
    <View style={styles.main}>
      {activeTab === 'dashboard' && <DashboardScreen />}
      {activeTab === 'money' && <MoneyScreen />}
      {activeTab === 'chat' && <ChatScreen />}
      {activeTab === 'plan' && <PlanScreen />}
      {activeTab === 'settings' && <SettingsScreen />}
      <BottomNav active={activeTab} onSelect={setActiveTab} />
    </View>
  );
};

export default function App() {
  const [fontsLoaded] = useFonts({
    Nunito_400Regular,
    Nunito_500Medium,
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
  });

  if (!fontsLoaded) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={COLORS.teal} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <AppProvider>
        <StatusBar style="dark" />
        <AppRouter />
      </AppProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
  },
  main: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
});
