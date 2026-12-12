import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CoinPill } from '../components/Coin';
import { MissionsTab } from '../components/menu/MissionsTab';
import { RecordsTab } from '../components/menu/RecordsTab';
import { SettingsTab } from '../components/menu/SettingsTab';
import { ShopTab } from '../components/menu/ShopTab';
import { feedback } from '../game/feedback';
import { useSettings } from '../settings/SettingsContext';

const TABS = [
  { id: 'records', label: 'Records' },
  { id: 'shop', label: 'Shop' },
  { id: 'missions', label: 'Missions' },
  { id: 'settings', label: 'Settings' },
] as const;
type TabId = (typeof TABS)[number]['id'];

/** Menu opened from the game: records, theme shop, missions, settings. */
export default function MenuScreen() {
  const s = useSettings();
  const { ui } = s;
  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<TabId>(TABS.some((t) => t.id === params.tab) ? (params.tab as TabId) : 'records');

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: ui.background }]}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          hitSlop={12}
          style={[styles.close, { backgroundColor: ui.surface, borderColor: ui.border }]}
        >
          <Text style={[styles.closeText, { color: ui.text }]}>✕</Text>
        </Pressable>
        <Text style={[styles.title, { color: ui.text }]}>Merge Drop</Text>
        <CoinPill amount={s.coins} ui={ui} />
      </View>

      <View style={[styles.tabs, { backgroundColor: ui.surface, borderColor: ui.border }]}>
        {TABS.map((t) => {
          const active = t.id === tab;
          return (
            <Pressable
              key={t.id}
              onPress={() => {
                feedback.tap();
                setTab(t.id);
              }}
              style={[styles.tab, active && { backgroundColor: ui.accent }]}
            >
              <Text style={[styles.tabText, { color: active ? ui.onAccent : ui.textDim }]}>{t.label}</Text>
              {t.id === 'missions' && s.claimable > 0 && !active && (
                <View style={[styles.dot, { backgroundColor: ui.accent }]} />
              )}
            </Pressable>
          );
        })}
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {tab === 'records' && <RecordsTab />}
        {tab === 'shop' && <ShopTab />}
        {tab === 'missions' && <MissionsTab />}
        {tab === 'settings' && <SettingsTab />}
      </ScrollView>

      <View style={styles.footer}>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [styles.play, { backgroundColor: ui.accent, opacity: pressed ? 0.85 : 1 }]}
        >
          <Text style={[styles.playText, { color: ui.onAccent }]}>▶  Back to game</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingTop: 8 },
  close: { width: 40, height: 40, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  closeText: { fontSize: 18, fontWeight: '800' },
  title: { flex: 1, fontSize: 22, fontWeight: '900' },
  tabs: { flexDirection: 'row', margin: 16, marginBottom: 4, padding: 4, borderRadius: 16, borderWidth: 1 },
  tab: { flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: 'center' },
  tabText: { fontSize: 14, fontWeight: '800' },
  dot: { position: 'absolute', top: 6, right: 8, width: 8, height: 8, borderRadius: 4 },
  content: { padding: 16, paddingBottom: 24 },
  footer: { paddingHorizontal: 16, paddingBottom: 12 },
  play: { paddingVertical: 15, borderRadius: 18, alignItems: 'center' },
  playText: { fontSize: 18, fontWeight: '900' },
});
