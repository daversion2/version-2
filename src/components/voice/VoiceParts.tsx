import React from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BorderRadius, Colors, Spacing, TextStyles } from '../../constants/theme';
import { useCopy } from '../../context/CopyContext';
import { KEEP_GOING_WORDS, START_WORDS, VOICE_NAMES, Words } from '../../data/voicePresets';
import { CUSTOM, VOICE_NAME_MAX, VOICE_WORD_MAX, VoiceDraft, WordsDraft } from '../../services/voice';

// =============================================================================
// YOUR VOICE: the pieces onboarding and Settings → Your voice share
// (docs/voice-and-receipts.md). They edit a VoiceDraft; services/voice.ts
// decides what it means and whether it's complete.
// =============================================================================

/** One placeholder for every voice until the drawings exist (spec, open question 1). */
export const VoiceIcon: React.FC<{ size?: number }> = ({ size = 48 }) => (
  <View style={[styles.icon, { width: size, height: size, borderRadius: size / 2 }]}>
    <Ionicons name="chatbubble-ellipses-outline" size={size * 0.55} color={Colors.white} />
  </View>
);

const Radio: React.FC<{ on: boolean }> = ({ on }) => (
  <View style={[styles.radio, on && styles.radioOn]}>{on ? <View style={styles.radioDot} /> : null}</View>
);

const Option: React.FC<{ on: boolean; label: string; onPress: () => void; children: React.ReactNode }> = ({
  on,
  label,
  onPress,
  children,
}) => (
  <TouchableOpacity
    style={[styles.option, on && styles.optionOn]}
    onPress={onPress}
    activeOpacity={0.7}
    accessibilityRole="radio"
    accessibilityState={{ checked: on }}
    accessibilityLabel={label}
  >
    <Radio on={on} />
    {children}
  </TouchableOpacity>
);

/** What do you call it? */
export const NamePicker: React.FC<{ value: VoiceDraft['name']; onChange: (v: VoiceDraft['name']) => void }> = ({
  value,
  onChange,
}) => {
  const t = useCopy();
  const custom = value.preset === CUSTOM;
  return (
    <View style={styles.options}>
      {VOICE_NAMES.map((name, i) => (
        <Option key={name} on={value.preset === i} label={name} onPress={() => onChange({ ...value, preset: i })}>
          <Text style={styles.optionText}>{name}</Text>
        </Option>
      ))}
      <View style={[styles.option, styles.optionTall, custom && styles.optionOn]}>
        <Radio on={custom} />
        <View style={styles.fields}>
          <Text style={styles.fieldLabel}>{t('voice.own', 'Write your own')}</Text>
          <TextInput
            style={styles.input}
            value={value.custom}
            onFocus={() => onChange({ ...value, preset: CUSTOM })}
            onChangeText={(text) => onChange({ preset: CUSTOM, custom: text })}
            placeholder={t('voice.name.placeholder', 'What you call it')}
            placeholderTextColor={Colors.gray}
            maxLength={VOICE_NAME_MAX}
            returnKeyType="done"
            accessibilityLabel={t('voice.name.ownLabel', 'Your own name for it')}
          />
        </View>
      </View>
    </View>
  );
};

/** One set of three words, for either question. */
export const WordsPicker: React.FC<{
  kind: 'start' | 'keepGoing';
  value: WordsDraft;
  onChange: (v: WordsDraft) => void;
}> = ({ kind, value, onChange }) => {
  const t = useCopy();
  const sets: readonly Words[] = kind === 'start' ? START_WORDS : KEEP_GOING_WORDS;
  const custom = value.preset === CUSTOM;
  const hints = [
    t('voice.words.easiest', 'Easiest'),
    t('voice.words.middle', 'Middle'),
    t('voice.words.hardest', 'Hardest'),
  ];
  const setWord = (i: number, text: string) => {
    const words: WordsDraft['custom'] = [...value.custom];
    words[i] = text;
    onChange({ preset: CUSTOM, custom: words });
  };
  return (
    <View style={styles.options}>
      {sets.map((words, i) => (
        <Option
          key={words.join('|')}
          on={value.preset === i}
          label={words.map((w, j) => `${j + 1} ${w}`).join(', ')}
          onPress={() => onChange({ ...value, preset: i })}
        >
          <View style={styles.chips}>
            {words.map((w, j) => (
              <Text key={j} style={styles.chip}>
                <Text style={styles.chipNumber}>{j + 1}</Text> {w}
              </Text>
            ))}
          </View>
        </Option>
      ))}
      <View style={[styles.option, styles.optionTall, custom && styles.optionOn]}>
        <Radio on={custom} />
        <View style={styles.fields}>
          <Text style={styles.fieldLabel}>{t('voice.own', 'Write your own')}</Text>
          {hints.map((hint, i) => (
            <View key={i} style={styles.wordRow}>
              <Text style={styles.chipNumber}>{i + 1}</Text>
              <TextInput
                style={[styles.input, styles.wordInput]}
                value={value.custom[i]}
                onFocus={() => onChange({ ...value, preset: CUSTOM })}
                onChangeText={(text) => setWord(i, text)}
                placeholder={hint}
                placeholderTextColor={Colors.gray}
                maxLength={VOICE_WORD_MAX}
                returnKeyType="done"
                accessibilityLabel={t('voice.words.ownLabel', 'Your own word for {level}', { level: i + 1 })}
              />
            </View>
          ))}
        </View>
      </View>
    </View>
  );
};

/** A rating question with the words filled in. Looks like the sheet; does nothing. */
export const WordsPreview: React.FC<{ title: string; kicker?: string; words: readonly string[]; note?: string }> = ({
  title,
  kicker,
  words,
  note,
}) => (
  <View style={styles.preview} accessible accessibilityLabel={`${title} ${words.map((w, i) => `${i + 1} ${w}`).join(', ')}`}>
    {kicker ? <Text style={styles.previewKicker}>{kicker}</Text> : null}
    <Text style={styles.previewTitle}>{title}</Text>
    {words.map((w, i) => (
      <View key={i} style={styles.previewRow}>
        <Text style={styles.previewNumber}>{i + 1}</Text>
        <Text style={styles.previewWord}>{w}</Text>
      </View>
    ))}
    {note ? <Text style={styles.fieldLabel}>{note}</Text> : null}
  </View>
);

/** The voice: icon and name. */
/** `card` = a white panel, for a grey page. */
export const VoiceBadge: React.FC<{ name: string; card?: boolean }> = ({ name, card }) => {
  const t = useCopy();
  return (
    <View style={[styles.badge, card && styles.badgeCard]}>
      <VoiceIcon />
      <View style={styles.badgeText}>
        <Text style={styles.badgeLabel}>{t('voice.badge', 'Your voice')}</Text>
        <Text style={styles.badgeName}>{name}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  icon: { backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  options: { gap: Spacing.sm },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 56,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: BorderRadius.md,
    borderWidth: 2,
    borderColor: Colors.border,
    backgroundColor: Colors.white,
  },
  optionOn: { borderColor: Colors.primary, backgroundColor: Colors.primary + '14' },
  optionTall: { alignItems: 'flex-start' },
  optionText: { ...TextStyles.callout, flex: 1, color: Colors.dark },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: Colors.gray,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOn: { borderColor: Colors.primary },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.primary },
  chips: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    ...TextStyles.subhead,
    color: Colors.dark,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.white,
    overflow: 'hidden',
  },
  chipNumber: { ...TextStyles.subhead, fontWeight: '700', color: Colors.primary },
  fields: { flex: 1, gap: 6 },
  fieldLabel: { ...TextStyles.footnote, color: Colors.gray },
  wordRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  wordInput: { flex: 1 },
  input: {
    ...TextStyles.callout,
    lineHeight: undefined,
    minHeight: 44,
    color: Colors.dark,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.sm,
    paddingHorizontal: 12,
    backgroundColor: Colors.white,
  },
  preview: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.white,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  previewKicker: { ...TextStyles.caption, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase', color: Colors.gray },
  previewTitle: { ...TextStyles.headline, color: Colors.dark },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: Colors.lightGray,
  },
  previewNumber: { ...TextStyles.headline, width: 18, textAlign: 'center', color: Colors.primary },
  previewWord: { ...TextStyles.subhead, flex: 1, color: Colors.dark },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.lightGray,
  },
  badgeCard: { backgroundColor: Colors.cardBg },
  badgeText: { flex: 1, gap: 2 },
  badgeLabel: { ...TextStyles.footnote, color: Colors.gray },
  badgeName: { ...TextStyles.title3, fontWeight: '700', color: Colors.dark },
});
