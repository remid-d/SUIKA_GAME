import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, AppState, BackHandler, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CoinIcon } from '../components/Coin';
import { GameCanvas } from '../components/GameCanvas';
import { Overlay } from '../components/Overlay';
import { PieceIcon } from '../components/PieceIcon';
import type { Reward } from '../game/economy';
import { GameEngine, type GameEvent, type GameState } from '../game/engine';
import { feedback, preloadSounds } from '../game/feedback';
import { sceneFor, THEMES } from '../game/themes';
import { useSettings } from '../settings/SettingsContext';

/** Home screen = the game: HUD (pause, coins, menu, next piece), the jar, and pause / game over panels. */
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
              setComboText(`Combo ×${e.combo}  +${e.points}`);
              comboOpacity.stopAnimation();
              comboOpacity.setValue(1);
              Animated.timing(comboOpacity, {
                toValue: 0,
                duration: 900,
                delay: 300,
                useNativeDriver: true,
              }).start();
            }
            break;
          case 'state':
            setState(engine.state);
            if (engine.state === 'over') {
              const result = store.current.finishGame(engine.score, engine.highestTier);
              setNewBest(result.newBest);
              setReward(result.reward);
              feedback.gameOver();
              if (result.reward.total > 0) setTimeout(() => feedback.coins(), 900);
            }
            break;
          case 'reset':
            setNextTier(engine.nextTier);
            setScore(0);
            setState('playing');
            setNewBest(false);
            setReward(null);
            comboOpacity.setValue(0);
            break;
        }
      }),
    [engine, comboOpacity],
  );

  // Opening the menu pauses the game; coming back resumes it (only if the menu button paused it).
  const pausedForMenu = useRef(false);
  const openMenu = (pause: boolean) => {
    if (pause && engine.state === 'playing') {
      engine.pause();
      pausedForMenu.current = true;
    }
    feedback.tap();
    router.push('/menu');
  };
  useFocusEffect(
    useCallback(() => {
      if (pausedForMenu.current) {
        pausedForMenu.current = false;
        engine.resume();
      }
    }, [engine]),
  );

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

  const textOnScene = darkMode ? '#FFFFFF' : '#1D1D24';
  const dimOnScene = darkMode ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.5)';
  const shownBest = Math.max(best, score);

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: scene.background }]}>
      <View style={styles.hud}>
        <Pressable
          onPress={() => engine.pause()}
          hitSlop={10}
          style={[styles.button, { backgroundColor: ui.surface, borderColor: ui.border }]}
        >
          <Text style={[styles.buttonText, { color: ui.text }]}>❚❚</Text>
        </Pressable>
        <Pressable
          onPress={() => openMenu(true)}
          hitSlop={10}
          style={[styles.button, { backgroundColor: ui.surface, borderColor: ui.border }]}
        >
          <Text style={[styles.buttonText, { color: ui.text }]}>☰</Text>
          {s.claimable > 0 && (
            <View style={[styles.dot, { backgroundColor: ui.accent }]}>
              <Text style={[styles.dotText, { color: ui.onAccent }]}>{s.claimable}</Text>
            </View>
          )}
        </Pressable>

        <View style={styles.bestBox}>
          <Text style={[styles.bestLabel, { color: dimOnScene }]}>BEST</Text>
          <Text style={[styles.bestValue, { color: textOnScene }]}>{shownBest}</Text>
        </View>

        <View style={[styles.next, { backgroundColor: ui.surface, borderColor: ui.border }]}>
          <Text style={[styles.nextLabel, { color: ui.textDim }]}>NEXT</Text>
          <PieceIcon tier={nextTier} theme={theme} size={36} />
        </View>
      </View>

      <View style={styles.scoreRow}>
        <View style={styles.coins}>
          <CoinIcon size={16} />
          <Text style={[styles.coinsText, { color: dimOnScene }]}>{s.coins}</Text>
        </View>
        <Text style={[styles.score, { color: textOnScene }]}>{score}</Text>
        <Animated.Text style={[styles.combo, { color: ui.accent, opacity: comboOpacity }]}>
          {comboText}
        </Animated.Text>
      </View>

      <GameCanvas theme={theme} scene={scene} engine={engine} />

      {state === 'paused' && (
        <Overlay
          title="Paused"
          ui={ui}
          buttons={[
            { label: 'Resume', onPress: () => engine.resume(), primary: true },
            { label: 'Restart', onPress: () => engine.reset() },
            { label: 'Menu', onPress: () => openMenu(false) },
          ]}
        />
      )}

      {state === 'over' && (
        <Overlay
          title="Game over"
          ui={ui}
          buttons={[
            { label: 'Play again', onPress: () => engine.reset(), primary: true },
            { label: 'Menu', onPress: () => openMenu(false) },
          ]}
        >
          <Text style={[styles.finalScore, { color: ui.text }]}>{score}</Text>
          {newBest ? (
            <Text style={[styles.newBest, { color: ui.accent }]}>New best score!</Text>
          ) : (
            <Text style={[styles.overLine, { color: ui.textDim }]}>Best: {best}</Text>
          )}
          <View style={styles.biggest}>
            <PieceIcon tier={engine.highestTier} theme={theme} size={44} />
            <Text style={[styles.overLine, { color: ui.textDim }]}>
              Biggest: <Text style={{ color: ui.text, fontWeight: '700' }}>{theme.tiers[engine.highestTier].name}</Text>
            </Text>
          </View>
          {reward && (
            <View style={[styles.reward, { backgroundColor: ui.surfaceAlt, borderColor: ui.border }]}>
              <View style={styles.rewardTotal}>
                <CoinIcon size={24} />
                <Text style={[styles.rewardValue, { color: ui.text }]}>+{reward.total}</Text>
              </View>
              <Text style={[styles.rewardLine, { color: ui.textDim }]}>
                {[
                  `Score ${reward.fromScore}`,
                  reward.bigPiece > 0 && `Big piece +${reward.bigPiece}`,
                  reward.record > 0 && `Record +${reward.record}`,
                ]
                  .filter(Boolean)
                  .join('  ·  ')}
              </Text>
            </View>
          )}
        </Overlay>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  hud: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingTop: 6,
    paddingBottom: 4,
  },
  button: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1 },
  buttonText: { fontSize: 15, fontWeight: '700' },
  dot: {
    position: 'absolute',
    top: -6,
    right: -6,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotText: { fontSize: 11, fontWeight: '900' },
  bestBox: { flex: 1, alignItems: 'center' },
  bestLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  bestValue: { fontSize: 16, fontWeight: '800', fontVariant: ['tabular-nums'] },
  next: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
    paddingLeft: 12,
    paddingRight: 6,
    borderRadius: 14,
    borderWidth: 1,
  },
  nextLabel: { fontSize: 12, fontWeight: '800', letterSpacing: 1 },
  scoreRow: { alignItems: 'center', height: 62 },
  coins: { position: 'absolute', left: 16, top: 10, flexDirection: 'row', alignItems: 'center', gap: 5 },
  coinsText: { fontSize: 14, fontWeight: '800', fontVariant: ['tabular-nums'] },
  score: { fontSize: 34, fontWeight: '800', fontVariant: ['tabular-nums'] },
  combo: { fontSize: 15, fontWeight: '800' },
  finalScore: { fontSize: 48, fontWeight: '800', textAlign: 'center', fontVariant: ['tabular-nums'] },
  newBest: { fontSize: 18, fontWeight: '800', textAlign: 'center' },
  overLine: { fontSize: 16, textAlign: 'center' },
  reward: { borderRadius: 14, borderWidth: 1, paddingVertical: 10, alignItems: 'center', gap: 2, marginBottom: 4 },
  rewardTotal: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rewardValue: { fontSize: 24, fontWeight: '800', fontVariant: ['tabular-nums'] },
  rewardLine: { fontSize: 13 },
  biggest: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 6 },
});
