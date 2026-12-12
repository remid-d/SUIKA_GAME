import { StyleSheet, View } from 'react-native';
import { DAILY_BONUS } from '../../game/economy';
import { feedback } from '../../game/feedback';
import { achievementLadder, dailyMissions, missionProgress, type Mission, type Stats } from '../../game/missions';
import { THEMES } from '../../game/themes';
import { useSettings } from '../../settings/SettingsContext';
import { ButtonLabel, Chunky, Sticker, T, Tag } from '../../ui/kit';
import { CANDY, CANDY_LIST, INK } from '../../ui/palette';
import { CoinIcon } from '../Coin';

/** Daily bonus, 3 daily missions and one-time achievements, all paid in coins. */
export function MissionsTab() {
  const s = useSettings();
  const { ui } = s;
  const theme = THEMES[s.themeId];
  const daily = dailyMissions(s.day);
  // One step per chain: ready to claim first, finished chains last.
  const rank = (a: ReturnType<typeof achievementLadder>[number]) =>
    a.claimed ? 2 : missionProgress(a.mission, s.life).done ? 0 : 1;
  const achievements = achievementLadder(s.achievements).sort((a, b) => rank(a) - rank(b));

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
        <Tag color={CANDY.green} size={18} tilt={-2}>
          Today
        </Tag>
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
        <Tag color={CANDY.purple} size={18} tilt={-2}>
          Achievements
        </Tag>
      </View>
      {achievements.map((a, i) => (
        <MissionRow
          key={a.mission.id}
          index={i + 3}
          mission={a.mission}
          title={a.mission.title(theme)}
          level={a.steps > 1 ? `Lv ${a.step}/${a.steps}` : undefined}
          stats={s.life}
          claimed={a.claimed}
          onClaim={() => claim(a.mission.id)}
        />
      ))}
    </View>
  );
}

function MissionRow({
  index,
  mission,
  title,
  level,
  stats,
  claimed,
  onClaim,
}: {
  index: number;
  mission: Mission;
  title: string;
  level?: string;
  stats: Stats;
  claimed: boolean;
  onClaim: () => void;
}) {
  const p = missionProgress(mission, stats);
  const showCount = mission.metric !== 'bestTier';
  const color = claimed ? '#FFFFFF' : CANDY_LIST[(index + 1) % CANDY_LIST.length];
  return (
    <Sticker color={color} tilt={index % 2 ? 0.8 : -0.8} style={[styles.row, claimed && { opacity: 0.6 }]}>
      <View style={{ flex: 1 }}>
        <View style={styles.titleLine}>
          <T font="bold" size={15} style={{ flexShrink: 1 }}>
            {title}
          </T>
          {level && (
            <View style={styles.level}>
              <T font="display" size={11} style={{ marginTop: 2 }}>
                {level}
              </T>
            </View>
          )}
        </View>
        <View style={styles.progressRow}>
          <View style={styles.bar}>
            <View style={[styles.barFill, { width: `${p.ratio * 100}%` }]} />
          </View>
          {showCount && (
            <T font="display" size={12} style={{ marginTop: 2 }}>
              {p.value.toLocaleString('en-US')}/{mission.target.toLocaleString('en-US')}
            </T>
          )}
        </View>
      </View>
      {claimed ? (
        <T font="display" size={15}>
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
  titleLine: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  level: { backgroundColor: '#FFFFFF', borderWidth: 2, borderColor: INK, borderRadius: 8, paddingHorizontal: 5 },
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
