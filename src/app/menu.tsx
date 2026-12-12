import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CoinPill } from '../components/Coin';
import { MissionsTab } from '../components/menu/MissionsTab';
import { RecordsTab } from '../components/menu/RecordsTab';
import { SettingsTab } from '../components/menu/SettingsTab';
import { ShopTab } from '../components/menu/ShopTab';
import { feedback } from '../game/feedback';
import { useSettings } from '../settings/SettingsContext';
import { ButtonLabel, Chunky, T, Tag } from '../ui/kit';
import { Bump, PopIn, Wiggle } from '../ui/motion';
import { CANDY, INK } from '../ui/palette';

const TABS = [
  { id: 'records', label: 'Records', icon: '🏆', color: CANDY.blue },
  { id: 'shop', label: 'Shop', icon: '🛍️', color: CANDY.pink },
  { id: 'missions', label: 'Missions', icon: '🎯', color: CANDY.green },
  { id: 'settings', label: 'Settings', icon: '⚙️', color: CANDY.orange },
] as const;
type TabId = (typeof TABS)[number]['id'];

/** Menu opened from the pause / game over panels: records, theme shop, missions, settings. */
export default function MenuScreen() {
  const s = useSettings();
  const { ui } = s;
  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<TabId>(TABS.some((t) => t.id === params.tab) ? (params.tab as TabId) : 'records');

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: ui.background }]}>
      <View style={styles.header}>
        <Chunky small color={CANDY.red} onPress={() => router.back()}>
          <ButtonLabel size={16}>X</ButtonLabel>
        </Chunky>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Tag color={CANDY.yellow} size={22} tilt={-3}>
            MERGE DROP
          </Tag>
        </View>
        <Bump trigger={s.coins}>
          <CoinPill amount={s.coins} />
        </Bump>
      </View>

      <View style={styles.tabs}>
        {TABS.map((t) => {
          const active = t.id === tab;
          return (
            <Pressable
              key={t.id}
              onPress={() => {
                feedback.tap();
                setTab(t.id);
              }}
              style={[
                styles.tab,
                {
                  backgroundColor: active ? t.color : '#FFFFFF',
                  transform: [{ translateY: active ? -3 : 0 }, { rotate: active ? '-2deg' : '0deg' }],
                },
              ]}
            >
              {active ? (
                <PopIn key={tab} from={0.4}>
                  <T size={18}>{t.icon}</T>
                </PopIn>
              ) : (
                <T size={18}>{t.icon}</T>
              )}
              <T font="display" size={12} color={INK} style={[styles.tabText, !active && { opacity: 0.6 }]}>
                {t.label}
              </T>
              {t.id === 'missions' && s.claimable > 0 && (
                <Wiggle style={styles.dot}>
                  <T font="display" size={11} color="#FFFFFF" style={{ marginTop: 2 }}>
                    {s.claimable}
                  </T>
                </Wiggle>
              )}
            </Pressable>
          );
        })}
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <PopIn touchable key={tab} from={0.92}>
          {tab === 'records' && <RecordsTab />}
          {tab === 'shop' && <ShopTab />}
          {tab === 'missions' && <MissionsTab />}
          {tab === 'settings' && <SettingsTab />}
        </PopIn>
      </ScrollView>

      <View style={styles.footer}>
        <Chunky color={CANDY.green} onPress={() => router.back()}>
          <ButtonLabel size={22}>▶ Back to game</ButtonLabel>
        </Chunky>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  tabs: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 6,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 3,
    borderBottomWidth: 6,
    borderColor: INK,
  },
  tabText: { marginTop: 3 },
  dot: {
    position: 'absolute',
    top: -10,
    right: -6,
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 4,
    backgroundColor: '#FF3B5C',
    borderWidth: 2,
    borderColor: INK,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: { padding: 16, paddingBottom: 24 },
  footer: { paddingHorizontal: 16, paddingBottom: 12 },
});
