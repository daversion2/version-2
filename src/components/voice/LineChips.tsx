import React from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { BorderRadius, Colors, Spacing, TextStyles } from '../../constants/theme';
import { useCopy } from '../../context/CopyContext';
import { VOICE_LINE_TEXT_MAX, VOICE_LINES, VoiceLineId } from '../../data/voiceLines';

interface Props {
  /** "What's the pull saying?" */
  question: string;
  line: VoiceLineId | null;
  text: string;
  /** Tapping the picked line clears it: null. */
  onLine: (line: VoiceLineId | null) => void;
  onText: (text: string) => void;
}

/** What the voice said, as one optional row (docs/voice-lines.md). Picking never saves anything itself. */
export const LineChips: React.FC<Props> = ({ question, line, text, onLine, onText }) => {
  const t = useCopy();
  return (
    <View style={styles.block}>
      <View style={styles.head}>
        <Text style={styles.question}>{question}</Text>
        <Text style={styles.optional}>{t('voiceLines.optional', 'optional')}</Text>
      </View>
      <View style={styles.chips}>
        {VOICE_LINES.map((l) => {
          const on = line === l.id;
          return (
            <TouchableOpacity
              key={l.id}
              style={[styles.chip, on && styles.chipOn]}
              onPress={() => onLine(on ? null : l.id)}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
            >
              <Text style={styles.chipText}>{t(`voiceLines.line.${l.id}`, l.label)}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
      {line === 'other' ? (
        <TextInput
          style={styles.input}
          value={text}
          onChangeText={onText}
          maxLength={VOICE_LINE_TEXT_MAX}
          placeholder={t('voiceLines.other.placeholder', 'Its words')}
          placeholderTextColor={Colors.gray}
          returnKeyType="done"
          accessibilityLabel={t('voiceLines.other.placeholder', 'Its words')}
        />
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  block: { gap: 10 },
  head: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.sm },
  question: { ...TextStyles.subhead, fontWeight: '600', color: Colors.dark, flex: 1 },
  optional: { ...TextStyles.subhead, color: Colors.gray },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: Colors.border,
    backgroundColor: Colors.white,
  },
  chipOn: { borderColor: Colors.primary, backgroundColor: Colors.primary + '14' },
  chipText: { ...TextStyles.subhead, color: Colors.dark },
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
});
