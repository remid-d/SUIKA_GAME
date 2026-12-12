import { Pressable, StyleSheet, Text, View } from 'react-native';
import { DAILY_BONUS } from '../../game/economy';
import { feedback } from '../../game/feedback';
import { ACHIEVEMENTS, dailyMissions, missionProgress, type Mission, type Stats } from '../../game/missions';
import { THEMES } from '../../game/themes';
import { useSettings } from '../../settings/SettingsContext';
import { CoinIcon } from '../Coin';

/** Daily bonus, 3 daily missions and one-time achievements, all paid in coins. */
export function MissionsTab() {
  const s = useSettings();
  const { ui } = s;
  const theme = THEMES[s.themeId];
  const daily = dailyMissions(s.day);
  // Unclaimed first, then claimed.
  const achievements = [...ACHIEVEMENTS].sort(
    (a, b) => Number(s.achievements.includes(a.id)) - Number(s.achievements.includes(b.id)),
  );

  const claim = (id: string) => {
    if (s.claimMission(id) > 0) feedback.coins();
  };

  return (
    <View>
      <View style={[styles.daily, { backgroundColor: ui.surface, borderColor: ui.border }]}>
        <CoinIcon size={30} />
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: ui.text }]}>Daily bonus</Text>
          <Text style={[styles.sub, { color: ui.textDim }]}>
            {s.dailyAvailable ? `+${DAILY_BONUS} coins waiting for you` : 'Claimed. Come back tomorrow!'}
          </Text>
        </View>
        {s.dailyAvailable && (
          <ClaimButton
            reward={DAILY_BONUS}
            ui={ui}
            onPress={() => {
              if (s.claimDaily() > 0) feedback.coins();
            }}
          />
        )}
      </View>

      <View style={styles.titleRow}>
        <Text style={[styles.section, { color: ui.textDim }]}>TODAY</Text>
        <Text style={[styles.section, { color: ui.textDim }]}>new missions at midnight</Text>
      </View>
      {daily.map((m) => (
        <MissionRow
          key={m.id}
          mission={m}
          title={m.title(theme)}
          stats={s.today}
          claimed={s.dailyClaimed.includes(m.id)}
          onClaim={() => claim(m.id)}
        />
      ))}

      <Text style={[styles.section, styles.sectionAlone, { color: ui.textDim }]}>ACHIEVEMENTS</Text>
      {achievements.map((m) => (
        <MissionRow
          key={m.id}
          mission={m}
          title={m.title(theme)}
          stats={s.life}
          claimed={s.achievements.includes(m.id)}
          onClaim={() => claim(m.id)}
        />
      ))}
    </View>
  );
}

function MissionRow({
  mission,
  title,
  stats,
  claimed,
  onClaim,
}: {
  mission: Mission;
  title: string;
  stats: Stats;
  claimed: boolean;
  onClaim: () => void;
}) {
  const { ui } = useSettings();
  const p = missionProgress(mission, stats);
  const showCount = mission.metric !== 'bestTier';
  return (
    <View style={[styles.row, { backgroundColor: ui.surface, borderColor: ui.border, opacity: claimed ? 0.55 : 1 }]}>
      <View style={{ flex: 1 }}>
        <Text style={[styles.title, { color: ui.text }]}>{title}</Text>
        <View style={styles.progressRow}>
          <View style={[styles.bar, { backgroundColor: ui.surfaceAlt }]}>
            <View style={[styles.barFill, { backgroundColor: ui.accent, width: `${p.ratio * 100}%` }]} />
          </View>
          {showCount && (
            <Text style={[styles.count, { color: ui.textDim }]}>
              {p.value.toLocaleString('en-US')}/{mission.target.toLocaleString('en-US')}
            </Text>
          )}
        </View>
      </View>
      {claimed ? (
        <Text style={[styles.done, { color: ui.textDim }]}>✓ Done</Text>
      ) : p.done ? (
        <ClaimButton reward={mission.reward} ui={ui} onPress={onClaim} />
      ) : (
        <View style={styles.reward}>
          <CoinIcon size={16} />
          <Text style={[styles.rewardText, { color: ui.text }]}>{mission.reward}</Text>
        </View>
      )}
    </View>
  );
}

function ClaimButton({ reward, ui, onPress }: { reward: number; ui: ReturnType<typeof useSettings>['ui']; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.claim, { backgroundColor: ui.accent, opacity: pressed ? 0.8 : 1 }]}
    >
      <CoinIcon size={16} />
      <Text style={[styles.claimText, { color: ui.onAccent }]}>+{reward}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  daily: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 18, borderWidth: 1 },
  title: { fontSize: 15, fontWeight: '800' },
  sub: { fontSize: 13, marginTop: 2 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 22, marginBottom: 10 },
  section: { fontSize: 13, fontWeight: '700', letterSpacing: 1.2 },
  sectionAlone: { marginTop: 22, marginBottom: 10 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 10,
  },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  bar: { flex: 1, height: 8, borderRadius: 4, overflow: 'hidden' },
  barFill: { height: 8, borderRadius: 4 },
  count: { fontSize: 12, fontVariant: ['tabular-nums'] },
  reward: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  rewardText: { fontSize: 15, fontWeight: '800', fontVariant: ['tabular-nums'] },
  claim: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 9, paddingHorizontal: 12, borderRadius: 12 },
  claimText: { fontSize: 15, fontWeight: '900' },
  done: { fontSize: 14, fontWeight: '800' },
});
