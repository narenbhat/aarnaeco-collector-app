import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import { useColorScheme, View, ActivityIndicator } from 'react-native';
import { Tabs } from 'expo-router';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { Activity, ClipboardList, DollarSign, User, Map } from 'lucide-react-native';
import { AppProvider, useApp } from '../context/AppContext';
import LoginScreen from '../components/LoginScreen';
import LogoSpinner from '../components/ui/LogoSpinner';

function TabLayoutContent() {
  const colorScheme = useColorScheme();
  const scheme = colorScheme ?? 'dark';
  const { isAuthenticated, isLoading } = useApp();

  if (isLoading) {
    return <LogoSpinner fullScreen size={64} />;
  }

  if (!isAuthenticated) {
    return <LoginScreen />;
  }

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#10b981', // emerald-500
        tabBarInactiveTintColor: '#94a3b8', // slate-400
        tabBarStyle: {
          backgroundColor: scheme === 'dark' ? '#0f172a' : '#ffffff',
          borderTopColor: scheme === 'dark' ? '#1e293b' : '#e2e8f0',
          height: 65,
          paddingBottom: 10,
          paddingTop: 8,
        },
        headerStyle: {
          backgroundColor: scheme === 'dark' ? '#0f172a' : '#ffffff',
          borderBottomColor: scheme === 'dark' ? '#1e293b' : '#e2e8f0',
          borderBottomWidth: 1,
        },
        headerTintColor: scheme === 'dark' ? '#ffffff' : '#0f172a',
        headerTitleStyle: {
          fontWeight: 'bold',
          fontSize: 16,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Dashboard',
          headerTitle: 'Logistics Operations',
          tabBarIcon: ({ color, size }) => <Activity color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="tasks"
        options={{
          title: 'Active Duty',
          headerTitle: 'Collection Task Flow',
          tabBarIcon: ({ color, size }) => <Map color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: 'History',
          headerTitle: 'Collection Log History',
          tabBarIcon: ({ color, size }) => <ClipboardList color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="earnings"
        options={{
          title: 'Earnings',
          headerTitle: 'Earning Statements',
          tabBarIcon: ({ color, size }) => <DollarSign color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          headerTitle: 'Collector Profile',
          tabBarIcon: ({ color, size }) => <User color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          href: null,
        }}
      />
    </Tabs>
  );
}

export default function TabLayout() {
  const colorScheme = useColorScheme();
  const scheme = colorScheme ?? 'dark';

  return (
    <AppProvider>
      <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
        <AnimatedSplashOverlay />
        <TabLayoutContent />
      </ThemeProvider>
    </AppProvider>
  );
}
