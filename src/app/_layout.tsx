import { Fredoka_500Medium } from '@expo-google-fonts/fredoka/500Medium';
import { Fredoka_600SemiBold } from '@expo-google-fonts/fredoka/600SemiBold';
import { Fredoka_700Bold } from '@expo-google-fonts/fredoka/700Bold';
import { LuckiestGuy_400Regular } from '@expo-google-fonts/luckiest-guy/400Regular';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SettingsProvider, useSettings } from '../settings/SettingsContext';

function RootStack() {
  const { ui, darkMode } = useSettings();
  return (
    <>
      <StatusBar style={darkMode ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: ui.background },
          animation: 'fade',
        }}
      >
        <Stack.Screen name="index" />
        {/* Menu slides up over the game, which stays paused underneath. */}
        <Stack.Screen name="menu" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [loaded, error] = useFonts({ Fredoka_500Medium, Fredoka_600SemiBold, Fredoka_700Bold, LuckiestGuy_400Regular });
  // A fraction of a second at launch; if fonts fail, the system font is used.
  if (!loaded && !error) return null;
  return (
    <SettingsProvider>
      <RootStack />
    </SettingsProvider>
  );
}
