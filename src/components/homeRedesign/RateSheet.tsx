import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
import { Ionicons } from '@expo/vector-icons';
import { BorderRadius, Colors, Spacing, TextStyles } from '../../constants/theme';
import type { TrackingField } from '../../data/practices';
import {
  MEALS_DAY_LEVELS,
  MEALS_DAY_QUESTION,
  KEEP_GOING_LEVELS,
  KEEP_GOING_QUESTION,
  KeepGoingApp,
  ResistanceLevel,
  START_LEVELS,
} from '../../constants/resistance';
import { formatMetricValue, stepMetric } from '../../services/lastMetrics';
import { asksStart, CheckinMode, CheckinRating } from '../../services/checkinRating';
import { useCopy } from '../../context/CopyContext';
import { useVoice } from '../../hooks/useVoice';
import { wordFor } from '../../services/voice';
import type { VoiceLineId } from '../../data/voiceLines';
import { asksLineAfter, cleanSaid, SaidLine, voiceInline } from '../../services/voiceLines';
import { LineChips } from '../voice/LineChips';
import { RatingExplainer } from '../home/RatingExplainer';
import { OverrideInfoButton } from '../home/OverrideInfoButton';

// =============================================================================
// THE RATING SHEET on Today, after a session hands back (services/miniApps.ts).
// What it asks depends on how the session began (services/checkinRating.ts):
//   'afterStart'  started in the app — the start was tapped on Start, so only
//                 keep going ("How hard was it to keep going?")
//   'both'        Done it or yesterday's session — "How hard was it to
//                 start?", then keep going, back to back
//   'late'        logged days later — keep going only
//   'meals'       a Meals day — "How hard was it to eat this way today?"
// The session's numbers sit above the first question. Tapping the last
// answer IS the save.
// =============================================================================

type Step = 'override' | 'keepGoing' | 'day';

interface Props {
  visible: boolean;
  /** The app, e.g. "Meditate". */
  habitName: string;
  /** The app's colour (AppColors), for the check mark. */
  appColor: string;
  mode: CheckinMode;
  /** Whose words keep going uses. */
  keepGoingApp: KeepGoingApp;
  fields: TrackingField[];
  initialValues: Record<string, number>;
  /** One line under the app name, e.g. "From your workout". */
  note?: string | null;
  /** First rating ever: explain the questions once (RatingExplainer). */
  explain?: boolean;
  /** The start, when it was tapped on the app's Start. */
  startLevel?: number;
  /** A line was already picked at the start, so it isn't asked again (docs/voice-lines.md). */
  lineSaid?: boolean;
  /** The last answer is the save, with what the voice said if it was picked. Throwing keeps the sheet open. */
  onRate: (rating: CheckinRating, values: Record<string, number>, said: SaidLine | null) => Promise<void>;
  onCancel: () => void;
}

const firstStep = (mode: CheckinMode): Step => (mode === 'meals' ? 'day' : asksStart(mode) ? 'override' : 'keepGoing');

export const RateSheet: React.FC<Props> = ({
  visible,
  habitName,
  appColor,
  mode,
  keepGoingApp,
  fields,
  initialValues,
  note,
  explain,
  startLevel,
  lineSaid = true,
  onRate,
  onCancel,
}) => {
  const t = useCopy();
  // The user's own words (Lab switch `voice`), or null for the standard ones.
  const voice = useVoice();
  const insets = useSafeAreaInsets();
  const [values, setValues] = useState<Record<string, number>>(initialValues);
  const [step, setStep] = useState<Step>(firstStep(mode));
  const [override, setOverride] = useState<number | undefined>(undefined);
  const [saving, setSaving] = useState<number | null>(null);
  const [line, setLine] = useState<VoiceLineId | null>(null);
  const [lineText, setLineText] = useState('');

  // Fresh each time it opens.
  useEffect(() => {
    if (visible) {
      setValues(initialValues);
      setStep(firstStep(mode));
      setOverride(undefined);
      setSaving(null);
      setLine(null);
      setLineText('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  // Only after a start that took something, and only if it wasn't said then.
  const asksLine = step === 'keepGoing' && asksLineAfter(override ?? startLevel, lineSaid);

  const save = async (rating: CheckinRating, level: number) => {
    if (saving !== null) return;
    setSaving(level);
    try {
      await onRate(rating, values, asksLine ? cleanSaid(line, lineText) : null);
    } catch {
      // The caller has already said what went wrong; let them try again.
      setSaving(null);
    }
  };

  const pick = (level: number) => {
    if (step === 'override') {
      setOverride(level);
      setStep('keepGoing');
    } else if (step === 'keepGoing') {
      save({ override, keepGoing: level }, level);
    } else {
      save({ day: level }, level);
    }
  };

  const startText = (level: ResistanceLevel): string =>
    wordFor(voice?.start ?? [], level.value) ?? t(`today.rate.start.${level.value}`, level.anchor);
  const levelText = (level: ResistanceLevel): string =>
    step === 'override'
      ? startText(level)
      : step === 'keepGoing'
        ? wordFor(voice?.keepGoing ?? [], level.value) ??
          t(`today.rate.keepGoing.${keepGoingApp}.${level.value}`, level.anchor)
        : t(`today.rate.meals.${level.value}`, level.label);

  const levels =
    step === 'override' ? START_LEVELS : step === 'keepGoing' ? KEEP_GOING_LEVELS[keepGoingApp] : MEALS_DAY_LEVELS;
  const kicker =
    step === 'override'
      ? t('today.rate.start.kicker', 'Getting started')
      : step === 'keepGoing'
        ? t('today.rate.keepGoing.kicker', 'Staying with it')
        : t('today.rate.meals.kicker', 'Today’s rating');
  const question =
    step === 'override'
      ? t('today.quick.question', 'How hard was it to start?')
      : step === 'keepGoing'
        ? t(`today.rate.keepGoing.${keepGoingApp}.question`, KEEP_GOING_QUESTION[keepGoingApp])
        : t('today.rate.meals.question', MEALS_DAY_QUESTION);
  const lastStep = step !== 'override';
  // The numbers belong with whichever question comes first.
  const shown = step === firstStep(mode) ? fields.filter((f) => typeof values[f.key] === 'number') : [];
  const chosen = override ? START_LEVELS.find((l) => l.value === override) : undefined;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onCancel}>
      <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Pressable style={styles.dismiss} onPress={onCancel} accessibilityLabel={t('today.quick.cancel', 'Cancel')} />
        <View
          style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, Spacing.md) + Spacing.md }]}
          accessibilityViewIsModal
        >
          <View style={styles.grabber} />
          <View style={styles.info}>
            <OverrideInfoButton />
          </View>

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            <View style={styles.head}>
              <View style={[styles.check, { backgroundColor: appColor }]}>
                <Ionicons name="checkmark" size={30} color={Colors.white} />
              </View>
              <Text style={styles.app}>{note ? `${habitName} · ${note}` : habitName}</Text>
              <Text style={[styles.kicker, { color: appColor }]}>{kicker}</Text>
              <Text style={styles.question} accessibilityRole="header">
                {question}
              </Text>
            </View>

            {explain && mode !== 'meals' && step === firstStep(mode) && <RatingExplainer />}

            {chosen && step === 'keepGoing' && (
              <TouchableOpacity
                style={styles.chosen}
                onPress={() => setStep('override')}
                disabled={saving !== null}
                accessibilityRole="button"
                accessibilityLabel={t('today.rate.change', 'Change getting started, {level}', { level: String(chosen.value) })}
              >
                <Text style={styles.chosenText} numberOfLines={1}>
                  {t('today.rate.start.short', 'Getting started')} {chosen.value} ·{' '}
                  {startText(chosen)}
                </Text>
                <Text style={[styles.chosenChange, { color: appColor }]}>{t('today.rate.changeShort', 'Change')}</Text>
              </TouchableOpacity>
            )}

            {shown.length > 0 && (
              <View style={styles.fields}>
                {shown.map((f, i) => (
                  <View key={f.key} style={[styles.field, i < shown.length - 1 && styles.fieldDivider]}>
                    <Text style={styles.fieldLabel} numberOfLines={1}>
                      {f.label}
                    </Text>
                    <TouchableOpacity
                      style={styles.stepBtn}
                      onPress={() => setValues((v) => ({ ...v, [f.key]: stepMetric(f, v[f.key], -1) }))}
                      accessibilityLabel={t('today.quick.less', 'Less {label}', { label: f.label })}
                    >
                      <Text style={styles.stepGlyph}>−</Text>
                    </TouchableOpacity>
                    <Text style={styles.fieldValue}>{formatMetricValue(f, values[f.key])}</Text>
                    <TouchableOpacity
                      style={styles.stepBtn}
                      onPress={() => setValues((v) => ({ ...v, [f.key]: stepMetric(f, v[f.key], 1) }))}
                      accessibilityLabel={t('today.quick.more', 'More {label}', { label: f.label })}
                    >
                      <Text style={styles.stepGlyph}>+</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}

            <View style={styles.ratings}>
              {levels.map((level) => (
                <TouchableOpacity
                  key={`${step}-${level.value}`}
                  style={[styles.rating, saving === level.value && { backgroundColor: appColor }]}
                  onPress={() => pick(level.value)}
                  disabled={saving !== null}
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityLabel={`${level.value}, ${levelText(level)}.`}
                >
                  {saving === level.value ? (
                    <ActivityIndicator color={Colors.white} />
                  ) : (
                    <>
                      <Text style={styles.ratingNumber}>{level.value}</Text>
                      <Text style={styles.ratingCaption} numberOfLines={2} adjustsFontSizeToFit={!!voice} minimumFontScale={0.8}>
                        {levelText(level)}
                      </Text>
                    </>
                  )}
                </TouchableOpacity>
              ))}
            </View>
            {asksLine ? (
              <LineChips
                question={t('voiceLines.after.atStart', 'What did {name} say at the start?', { name: voiceInline(voice?.name) })}
                line={line}
                text={lineText}
                onLine={setLine}
                onText={setLineText}
              />
            ) : null}
            <Text style={styles.hint}>
              {step === 'override'
                ? t('today.rate.hint.start', 'Rate the start, not the session. Then: how hard it was to keep going.')
                : lastStep
                  ? asksLine
                    ? t('today.rate.hint.saveNumbers', 'Tap 1, 2 or 3 to save.')
                    : t('today.rate.hint.save', 'Tap one to save.')
                  : ''}
            </Text>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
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
    gap: 20,
    maxHeight: '94%',
    flexShrink: 1,
  },
  scroll: { flexGrow: 0, flexShrink: 1 },
  content: { gap: 20 },
  grabber: { alignSelf: 'center', width: 36, height: 5, borderRadius: 3, backgroundColor: Colors.separator },
  info: { position: 'absolute', top: Spacing.md, right: Spacing.md, zIndex: 1 },
  head: { alignItems: 'center', gap: Spacing.sm, paddingTop: Spacing.xs },
  check: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  app: { ...TextStyles.subhead, color: Colors.gray, textAlign: 'center' },
  kicker: { ...TextStyles.footnote, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: -4 },
  question: { ...TextStyles.title2, color: Colors.dark, textAlign: 'center' },
  chosen: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.lightGray,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    minHeight: 44,
  },
  chosenText: { ...TextStyles.subhead, flex: 1, color: Colors.label2 },
  chosenChange: { ...TextStyles.subhead, fontWeight: '600' },
  fields: { backgroundColor: Colors.lightGray, borderRadius: BorderRadius.md, paddingLeft: Spacing.md },
  field: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingVertical: 6, paddingRight: 6 },
  fieldDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: Colors.separator },
  fieldLabel: { ...TextStyles.body, flex: 1, color: Colors.dark },
  stepBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.cardBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepGlyph: { fontSize: 22, lineHeight: 26, color: Colors.primary },
  fieldValue: { ...TextStyles.headline, minWidth: 72, textAlign: 'center', color: Colors.dark },
  ratings: { flexDirection: 'row', gap: 10 },
  rating: {
    flex: 1,
    minHeight: 92,
    paddingHorizontal: Spacing.xs + 2,
    paddingVertical: Spacing.sm,
    borderRadius: 18,
    backgroundColor: Colors.lightGray,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  ratingNumber: { ...TextStyles.title1, color: Colors.dark },
  ratingCaption: { ...TextStyles.subhead, fontWeight: '500', color: Colors.label2, textAlign: 'center' },
  hint: { ...TextStyles.footnote, color: Colors.gray, textAlign: 'center', marginTop: -Spacing.sm },
});
