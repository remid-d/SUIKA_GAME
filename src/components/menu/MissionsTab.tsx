import { StyleSheet, View } from 'react-native';
import { DAILY_BONUS } from '../../game/economy';
import { feedback } from '../../game/feedback';
import { ACHIEVEMENTS, dailyMissions, missionProgress, type Mission, type Stats } from '../../game/missions';
import { THEMES } from '../../game/themes';
import { useSettings } from '../../settings/SettingsContext';
import { ButtonLabel, Chunky, Shout, Sticker, T } from '../../ui/kit';
import { CANDY, CANDY_LIST, INK } from '../../ui/palette';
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
      <Sticker color={CANDY.yellow} tilt={-1.5} style={styles.daily}>
        <T size={34}>🎁</T>
        <View style={{ flex: 1 }}>
          <T font="display" size={20} style={{ marginTop: 3 }}>
            Daily gift
          </T>
          <T font="semi" size={13}>
            {s.dailyAvailable ? `+${DAILY_BONUS} coins waiting for you!` : 'Claimed! Come back tomorrow.'}
          </T>
        </View>
        {s.dailyAvailable && (
          <ClaimButton
            reward={DAILY_BONUS}
            onPress={() => {
              if (s.claimDaily() > 0) feedback.coins();
            }}
          />
        )}
      </Sticker>

      <View style={styles.titleRow}>
        <Shout size={22} color={ui.heading}>
          Today
        </Shout>
        <T font="semi" size={12} color={ui.textDim}>
          new missions at midnight
        </T>
      </View>
      {daily.map((m, i) => (
        <MissionRow
          key={m.id}
          index={i}
          mission={m}
          title={m.title(theme)}
          stats={s.today}
          claimed={s.dailyClaimed.includes(m.id)}
          onClaim={() => claim(m.id)}
        />
      ))}

      <View style={styles.titleRow}>
        <Shout size={22} color={ui.heading}>
          Achievements
        </Shout>
      </View>
      {achievements.map((m, i) => (
        <MissionRow
          key={m.id}
          index={i + 3}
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
  index,
  mission,
  title,
  stats,
  claimed,
  onClaim,
}: {
  index: number;
  mission: Mission;
  title: string;
  stats: Stats;
  claimed: boolean;
  onClaim: () => void;
}) {
  const { ui } = useSettings();
  const p = missionProgress(mission, stats);
  const showCount = mission.metric !== 'bestTier';
  const color = claimed ? ui.surfaceAlt : CANDY_LIST[(index + 1) % CANDY_LIST.length];
  return (
    <Sticker color={color} tilt={index % 2 ? 0.8 : -0.8} style={[styles.row, claimed && { opacity: 0.6 }]}>
      <View style={{ flex: 1 }}>
        <T font="bold" size={15} color={claimed ? ui.textDim : INK}>
          {title}
        </T>
        <View style={styles.progressRow}>
          <View style={styles.bar}>
            <View style={[styles.barFill, { width: `${p.ratio * 100}%` }]} />
          </View>
          {showCount && (
            <T font="display" size={12} color={claimed ? ui.textDim : INK} style={{ marginTop: 2 }}>
              {p.value.toLocaleString('en-US')}/{mission.target.toLocaleString('en-US')}
            </T>
          )}
        </View>
      </View>
      {claimed ? (
        <T font="display" size={15} color={ui.textDim}>
          ✓ Done
        </T>
      ) : p.done ? (
        <ClaimButton reward={mission.reward} onPress={onClaim} />
      ) : (
        <View style={styles.reward}>
          <CoinIcon size={18} />
          <T font="display" size={16} style={{ marginTop: 3 }}>
            {mission.reward}
          </T>
        </View>
      )}
    </Sticker>
  );
}

function ClaimButton({ reward, onPress }: { reward: number; onPress: () => void }) {
  return (
    <Chunky small color={CANDY.green} onPress={onPress}>
      <CoinIcon size={16} />
      <ButtonLabel size={16}>+{reward}</ButtonLabel>
    </Chunky>
  );
}

const styles = StyleSheet.create({
  daily: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 22, marginBottom: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, marginBottom: 12, borderRadius: 18 },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  bar: { flex: 1, height: 14, borderRadius: 7, overflow: 'hidden', borderWidth: 2.5, borderColor: INK, backgroundColor: '#FFFFFF' },
  barFill: { height: '100%', backgroundColor: INK },
  reward: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: INK,
    borderRadius: 999,
    paddingVertical: 3,
    paddingHorizontal: 9,
  },
});
