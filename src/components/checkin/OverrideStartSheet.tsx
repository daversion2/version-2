import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, TextStyles } from '../../constants/theme';
import { ResistanceLevel, START_LEVELS } from '../../constants/resistance';
import { useCopy } from '../../context/CopyContext';
import { useVoice } from '../../hooks/useVoice';
import { wordFor } from '../../services/voice';
import { useAuth } from '../../context/AuthContext';
import type { VoiceLineId } from '../../data/voiceLines';
import {
  bailArgument,
  cleanSaid,
  lineLabel,
  SaidLine,
  saveArgument,
  startArgument,
  voiceInline,
  VoiceLineApp,
} from '../../services/voiceLines';
import { LineChips } from '../voice/LineChips';
import { OverrideInfoButton } from '../home/OverrideInfoButton';

// =============================================================================
// THE OVERRIDE, ON START (constants/resistance.ts, "TWO RATINGS").
//
// Every Start in Workouts and Meditate goes through this sheet: "How hard is
// it to start?", and the three answers ARE the start button — tapping one
// saves the override onto the session and starts it. Asked here because this
// is where the resistance is; asked at the end it was remembered, and a good
// session made the start look easier than it was.
//
// Above the answers, one optional row: what the voice is saying to talk you out
// of it (docs/voice-lines.md). A line never starts anything, and it's saved only
// with a start. Backdrop or Cancel: nothing starts and nothing is saved. With a
// line picked, Cancel becomes "Not today": the line is saved as the one that won.
// =============================================================================

interface Props {
  visible: boolean;
  /** "Workouts", "Meditate". */
  appName: string;
  accent: string;
  onPick: (level: number, said: SaidLine | null) => void;
  onCancel: () => void;
  /** "Not today", with a line picked. */
  onBail: (said: SaidLine) => void;
}

export const OverrideStartSheet: React.FC<Props> = ({ visible, appName, accent, onPick, onCancel, onBail }) => {
  const t = useCopy();
  const insets = useSafeAreaInsets();
  // The user's own words (Lab switch `voice`): no sublabel of ours under their word.
  const voice = useVoice();
  const [line, setLine] = useState<VoiceLineId | null>(null);
  const [text, setText] = useState('');
  const [lost, setLost] = useState<SaidLine | null>(null);
  // Fresh each time it opens.
  useEffect(() => {
    if (!visible) return;
    setLine(null);
    setText('');
    setLost(null);
  }, [visible]);
  const said = cleanSaid(line, text);
  const label = (level: ResistanceLevel) =>
    wordFor(voice?.start ?? [], level.value) ?? t(`start.level.${level.value}.label`, level.label);
  const sub = (level: ResistanceLevel) => (voice ? null : t(`start.level.${level.value}.sub`, level.sublabel));
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onCancel}>
      <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={styles.dismiss} onPress={onCancel} accessibilityLabel={t('start.override.cancel', 'Cancel')} />
        <View
          style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, Spacing.md) + Spacing.md }]}
          accessibilityViewIsModal
        >
          <View style={styles.grabber} />
          <View style={styles.info}>
            <OverrideInfoButton />
          </View>
          {lost ? (
            <View style={styles.lost}>
              <Text style={styles.question} accessibilityRole="header">
                {t('voiceLines.lost', '“{line}.” It won that one.', { line: lineLabel(lost) })}
              </Text>
              <TouchableOpacity style={[styles.back, { backgroundColor: accent }]} onPress={() => setLost(null)} accessibilityRole="button">
                <Text style={styles.backText}>{t('voiceLines.lost.back', 'Back at it?')}</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={onCancel} style={styles.cancel} accessibilityRole="button">
                <Text style={styles.cancelText}>{t('voiceLines.lost.close', 'Not today')}</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <ScrollView
              style={styles.scroll}
              contentContainerStyle={styles.content}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              bounces={false}
            >
              <View style={styles.head}>
                <Text style={[styles.kicker, { color: accent }]}>
                  {t('start.override.kickerStarted', 'Getting started')} · {appName}
                </Text>
                <Text style={styles.question} accessibilityRole="header">
                  {t('start.override.question', 'How hard is it to start?')}
                </Text>
              </View>
              <LineChips
                question={t('voiceLines.start.question', 'What’s {name} saying?', { name: voiceInline(voice?.name) })}
                line={line}
                text={text}
                onLine={setLine}
                onText={setText}
              />
              <View style={styles.levels}>
                {START_LEVELS.map((level) => (
                  <TouchableOpacity
                    key={level.value}
                    style={styles.level}
                    onPress={() => onPick(level.value, said)}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel={`${level.value}, ${[label(level), sub(level)].filter(Boolean).join('. ')}. Starts.`}
                  >
                    <Text style={[styles.number, { color: accent }]}>{level.value}</Text>
                    <View style={styles.levelText}>
                      <Text style={styles.label}>{label(level)}</Text>
                      {sub(level) ? <Text style={styles.sub}>{sub(level)}</Text> : null}
                    </View>
                    <Text style={[styles.go, { color: accent }]}>{t('start.override.go', 'Start')} ›</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={styles.hint}>{t('start.override.hintNumbers', 'Tap 1, 2 or 3 to start.')}</Text>
              <TouchableOpacity
                onPress={() => {
                  if (!said) return onCancel();
                  onBail(said);
                  setLost(said);
                }}
                style={styles.cancel}
                accessibilityRole="button"
              >
                <Text style={styles.cancelText}>
                  {said ? t('voiceLines.start.bail', 'Not today. It won this one.') : t('start.override.cancel', 'Cancel')}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

/** iOS drops what's presented while a modal is still animating away. */
const SHEET_EXIT_MS = 300;

/**
 * `ask(start)` opens the sheet; picking a level closes it and then calls
 * `start(level)`, which returns the new session's id so the line picked (if
 * any) can be saved with it. Render `sheet` once in the screen.
 */
type Start = (level: number) => string | undefined | Promise<string | undefined>;

export const useOverrideStart = (app: VoiceLineApp, appName: string, accent: string) => {
  const { user } = useAuth();
  const [visible, setVisible] = useState(false);
  const pending = useRef<Start | null>(null);

  const ask = useCallback((start: Start) => {
    pending.current = start;
    setVisible(true);
  }, []);

  const begin = async (start: Start, level: number, said: SaidLine | null) => {
    const sessionId = await start(level);
    if (user && said && sessionId) {
      saveArgument(user.uid, startArgument({ ...said, app, now: new Date(), sessionId, level }));
    }
  };

  const pick = (level: number, said: SaidLine | null) => {
    const start = pending.current;
    pending.current = null;
    setVisible(false);
    if (start) setTimeout(() => begin(start, level, said), SHEET_EXIT_MS);
  };

  const cancel = () => {
    pending.current = null;
    setVisible(false);
  };

  const bail = (said: SaidLine) => {
    if (user) saveArgument(user.uid, bailArgument({ ...said, app, now: new Date() }));
  };

  const sheet = (
    <OverrideStartSheet
      visible={visible}
      appName={appName}
      accent={accent}
      onPick={pick}
      onCancel={cancel}
      onBail={bail}
    />
  );
  return { ask, sheet };
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: Colors.overlay, justifyContent: 'flex-end' },
  dismiss: { flex: 1 },
  sheet: {
    backgroundColor: Colors.cardBg,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: Spacing.sm,
    gap: Spacing.md,
    maxHeight: '94%',
    flexShrink: 1,
  },
  scroll: { flexGrow: 0, flexShrink: 1 },
  content: { gap: Spacing.md },
  lost: { gap: Spacing.md, paddingTop: Spacing.md },
  back: { minHeight: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  backText: { ...TextStyles.headline, color: Colors.white },
  grabber: { alignSelf: 'center', width: 36, height: 5, borderRadius: 3, backgroundColor: Colors.separator },
  info: { position: 'absolute', top: Spacing.md, right: Spacing.md, zIndex: 1 },
  head: { gap: Spacing.xs, paddingTop: Spacing.xs },
  kicker: { ...TextStyles.footnote, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.6 },
  question: { ...TextStyles.title2, color: Colors.dark },
  levels: { gap: 10 },
  level: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    minHeight: 64,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: 18,
    backgroundColor: Colors.lightGray,
  },
  number: { ...TextStyles.title1, width: 28, textAlign: 'center' },
  levelText: { flex: 1, gap: 2 },
  label: { ...TextStyles.headline, color: Colors.dark },
  sub: { ...TextStyles.subhead, color: Colors.label2 },
  go: { ...TextStyles.subhead, fontWeight: '700' },
  hint: { ...TextStyles.footnote, color: Colors.gray, textAlign: 'center' },
  cancel: { alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: Spacing.md },
  cancelText: { ...TextStyles.body, color: Colors.gray },
});
