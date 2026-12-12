import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, AppState, BackHandler, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CoinIcon, CoinPill } from '../components/Coin';
import { GameCanvas } from '../components/GameCanvas';
import { Overlay, PANEL_DIM } from '../components/Overlay';
import { PieceIcon } from '../components/PieceIcon';
import type { Reward } from '../game/economy';
import { GameEngine, type GameEvent, type GameState } from '../game/engine';
import { feedback, preloadSounds } from '../game/feedback';
import { sceneFor, THEMES } from '../game/themes';
import { useSettings } from '../settings/SettingsContext';
import { ButtonLabel, Chunky, Sticker, T, Tag } from '../ui/kit';
import { Bump, PopIn, Wiggle } from '../ui/motion';
import { CANDY, INK } from '../ui/palette';

/** Home screen = the game: HUD (pause, best, next piece, score, coins), the jar, and pause / game over panels.
 *  The menu is reached from the pause and game over panels only. */
export default function GameScreen() {
  const s = useSettings();
  const { darkMode, best, ui } = s;
  const theme = THEMES[s.themeId];
  const scene = sceneFor(theme, darkMode);

  const [engine] = useState(() => new GameEngine());
  const [nextTier, setNextTier] = useState(engine.nextTier);
  const [score, setScore] = useState(0);
  const [state, setState] = useState<GameState>('playing');
  const [newBest, setNewBest] = useState(false);
  const [reward, setReward] = useState<Reward | null>(null);
  const [comboText, setComboText] = useState('');
  const [comboOpacity] = useState(() => new Animated.Value(0));
  const [comboPop] = useState(() => new Animated.Value(1));

  /** State as last seen by the event handler (to pick the pause / resume sound). */
  const shownState = useRef<GameState>('playing');

  // Latest store functions without re-subscribing to the engine.
  const store = useRef(s);
  useEffect(() => {
    store.current = s;
  }, [s]);

  useEffect(() => preloadSounds(), []);

  useEffect(
    () =>
      engine.subscribe((e: GameEvent) => {
        switch (e.type) {
          case 'next':
            setNextTier(engine.nextTier);
            break;
          case 'drop':
            store.current.recordPiece(e.tier);
            feedback.drop();
            break;
          case 'merge':
            setScore(engine.score);
            store.current.recordMerge(e.tier, e.combo);
            feedback.merge(e.tier);
            if (e.combo >= 2) {
              feedback.combo(e.combo);
              setComboText(`Combo ×${e.combo}  +${e.points}`);
              comboOpacity.stopAnimation();
              comboOpacity.setValue(1);
              comboPop.setValue(0);
              Animated.spring(comboPop, {
                toValue: 1,
                friction: 4,
                tension: 180,
                useNativeDriver: true,
              }).start();
              Animated.timing(comboOpacity, {
                toValue: 0,
                duration: 900,
                delay: 300,
                useNativeDriver: true,
              }).start();
            }
            break;
          case 'danger':
            if (engine.state === 'playing') feedback.warning(e.level);
            break;
          case 'state':
            if (shownState.current === 'playing' && engine.state === 'paused') feedback.pause();
            if (shownState.current === 'paused' && engine.state === 'playing') feedback.resume();
            shownState.current = engine.state;
            setState(engine.state);
            if (engine.state === 'over') {
              const result = store.current.finishGame(engine.score, engine.highestTier);
              setNewBest(result.newBest);
              setReward(result.reward);
              feedback.gameOver();
              if (result.newBest) setTimeout(() => feedback.record(), 1000);
              if (result.reward.total > 0) setTimeout(() => feedback.coins(), result.newBest ? 2000 : 900);
            }
            break;
          case 'reset':
            setNextTier(engine.nextTier);
            setScore(0);
            setState('playing');
            shownState.current = 'playing';
            setNewBest(false);
            setReward(null);
            comboOpacity.setValue(0);
            break;
        }
      }),
    [engine, comboOpacity, comboPop],
  );

  // The menu screen is built in the background shortly after launch, so the first
  // "Menu" tap opens it at once instead of stalling while it renders for the first time.
  useEffect(() => {
    const t = setTimeout(() => router.prefetch('/menu'), 1500);
    return () => clearTimeout(t);
  }, []);

  // Ignore a second tap while the menu is already sliding in (it would open twice).
  const menuOpenedAt = useRef(0);
  const openMenu = () => {
    const now = Date.now();
    if (now - menuOpenedAt.current < 1000) return;
    menuOpenedAt.current = now;
    feedback.swoosh();
    router.push('/menu');
  };

  // Pause automatically when the app goes to the background.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => {
      if (st !== 'active') engine.pause();
    });
    return () => sub.remove();
  }, [engine]);

  // Android back button: open the pause menu instead of leaving the game.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (engine.state === 'playing') {
        engine.pause();
        return true;
      }
      if (engine.state === 'paused') {
        engine.resume();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [engine]);

  const shownBest = Math.max(best, score);

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: scene.background }]}>
      <View style={styles.hud}>
        <Chunky small color={CANDY.yellow} onPress={() => engine.pause()} faceStyle={styles.pauseFace}>
          <ButtonLabel size={22}>II</ButtonLabel>
          {s.claimable > 0 && (
            <Wiggle style={styles.dot}>
              <T font="display" size={11} color="#FFFFFF" style={{ marginTop: 2 }}>
                {s.claimable}
              </T>
            </Wiggle>
          )}
        </Chunky>

        <Bump trigger={shownBest} amount={0.12}>
          <Sticker color={CANDY.blue} style={styles.best} tilt={-2}>
            <T font="display" size={13} style={styles.smallLabel}>
              BEST
            </T>
            <T font="display" size={22}>
              {shownBest}
            </T>
          </Sticker>
        </Bump>

        <View style={{ flex: 1 }} />

        <Bump trigger={nextTier} amount={0.15}>
          <Sticker color={CANDY.pink} style={styles.next} tilt={2}>
            <T font="display" size={13} style={styles.smallLabel}>
              NEXT
            </T>
            <PieceIcon tier={nextTier} theme={theme} size={50} />
          </Sticker>
        </Bump>
      </View>

      <View style={styles.scoreRow}>
        <View style={styles.coins}>
          <Bump trigger={s.coins}>
            <CoinPill amount={s.coins} small />
          </Bump>
        </View>
        <Bump trigger={score} amount={0.18}>
          <Sticker color="#FFFFFF" tilt={-2} style={styles.scoreBox}>
            <T font="display" size={32} style={{ marginTop: 5 }}>
              {score}
            </T>
          </Sticker>
        </Bump>
        <Animated.View
          style={[
            styles.comboWrap,
            {
              opacity: comboOpacity,
              transform: [
                {
                  translateY: comboOpacity.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-16, 0],
                  }),
                },
                {
                  scale: comboPop.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.3, 1],
                  }),
                },
              ],
            },
          ]}
        >
          <Tag color={CANDY.pink} size={15} tilt={3}>
            {comboText}
          </Tag>
        </Animated.View>
      </View>

      <GameCanvas theme={theme} scene={scene} engine={engine} />

      {state === 'paused' && (
        <Overlay
          title="PAUSED"
          ui={ui}
          buttons={[
            {
              label: 'Resume',
              onPress: () => engine.resume(),
              color: CANDY.green,
            },
            {
              label: 'Menu',
              onPress: openMenu,
              color: CANDY.blue,
              badge: s.claimable,
            },
            {
              label: 'Restart',
              onPress: () => engine.reset(),
              color: CANDY.orange,
            },
          ]}
        />
      )}

      {state === 'over' && (
        <Overlay
          title="GAME OVER"
          ui={ui}
          buttons={[
            {
              label: 'Play again',
              onPress: () => engine.reset(),
              color: CANDY.green,
            },
            {
              label: 'Menu',
              onPress: openMenu,
              color: CANDY.blue,
              badge: s.claimable,
            },
          ]}
        >
          <T font="display" size={54} style={[styles.center, { marginTop: 6 }]}>
            {score}
          </T>
          {newBest ? (
            <Wiggle style={{ alignSelf: 'center' }}>
              <Sticker color={CANDY.pink} tilt={-3} style={styles.recordTag}>
                <T font="display" size={18}>
                  NEW BEST SCORE!
                </T>
              </Sticker>
            </Wiggle>
          ) : (
            <T font="semi" size={16} color={PANEL_DIM} style={styles.center}>
              Best: {best}
            </T>
          )}
          <View style={styles.biggest}>
            <PieceIcon tier={engine.highestTier} theme={theme} size={44} />
            <T font="semi" size={16} color={PANEL_DIM}>
              Biggest:{' '}
              <T font="bold" size={16}>
                {theme.tiers[engine.highestTier].name}
              </T>
            </T>
          </View>
          {reward && (
            <PopIn delay={450} from={0.3}>
              <Sticker color={CANDY.yellow} style={styles.reward} tilt={1.5}>
                <View style={styles.rewardTotal}>
                  <CoinIcon size={26} />
                  <T font="display" size={28} style={{ marginTop: 4 }}>
                    +{reward.total}
                  </T>
                </View>
                <T font="semi" size={13}>
                  {[
                    `Score ${reward.fromScore}`,
                    reward.bigPiece > 0 && `Big piece +${reward.bigPiece}`,
                    reward.record > 0 && `Record +${reward.record}`,
                  ]
                    .filter(Boolean)
                    .join('  ·  ')}
                </T>
              </Sticker>
            </PopIn>
          )}
        </Overlay>
      )}
    </SafeAreaView>
  );
}

/** Outer height of the top bar items (50 px preview + padding + sticker borders). */
const HUD_HEIGHT = 64;

const styles = StyleSheet.create({
  screen: { flex: 1 },
  hud: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingTop: 6,
    paddingBottom: 4,
  },
  // Pause, Best and Next share one height: the Next sticker with its 50 px preview.
  // Narrow, so Best sits left of the centered score instead of above it.
  pauseFace: { height: HUD_HEIGHT, width: 44, paddingVertical: 0, paddingHorizontal: 0 },
  dot: {
    position: 'absolute',
    top: -9,
    right: -9,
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
  best: {
    height: HUD_HEIGHT,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
  },
  next: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: HUD_HEIGHT,
    paddingLeft: 10,
    paddingRight: 4,
    borderRadius: 16,
  },
  smallLabel: { marginTop: 2 },
  scoreRow: {
    alignItems: 'center',
    height: 84,
    paddingTop: 4,
    zIndex: 2,
    elevation: 2,
  },
  scoreBox: {
    paddingHorizontal: 18,
    paddingVertical: 0,
    borderRadius: 16,
    minWidth: 90,
    alignItems: 'center',
  },
  coins: { position: 'absolute', left: 14, top: 12 },
  comboWrap: {
    position: 'absolute',
    bottom: -10,
    alignItems: 'center',
    zIndex: 3,
    elevation: 3,
  },
  center: { textAlign: 'center' },
  recordTag: {
    alignSelf: 'center',
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 14,
  },
  reward: {
    paddingVertical: 8,
    alignItems: 'center',
    gap: 2,
    marginBottom: 4,
    borderRadius: 16,
  },
  rewardTotal: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  biggest: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 2,
  },
});
