import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BorderRadius, Colors, Spacing, TextStyles } from '../../constants/theme';
import { useCopy } from '../../context/CopyContext';
import { VOICE_LINES } from '../../data/voiceLines';
import { lineLabel, SaidLine, voiceInline, VoiceLineApp } from '../../services/voiceLines';
import { Copy } from '../common/Copy';

interface Props {
  app: VoiceLineApp;
  /** The user's name for the voice; absent = the pull. */
  voiceName?: string;
  onSaid: (said: SaidLine) => void;
  /** "Something real came up": nothing is saved, and it isn't a loss. */
  onRealReason: () => void;
  onClose: () => void;
}

/**
 * The morning after a plan that didn't happen (docs/voice-lines.md). One tap,
 * once. "Other" is left out: this is one tap, and the typing lives elsewhere.
 */
export const MissedPlanCard: React.FC<Props> = ({ app, voiceName, onSaid, onRealReason, onClose }) => {
  const t = useCopy();
  const [reply, setReply] = useState<string | null>(null);
  const [back, setBack] = useState<string | null>(null);

  if (reply) {
    return (
      <View style={styles.card}>
        <Text style={styles.title} accessibilityRole="header">
          {reply}
        </Text>
        {back ? <Text style={styles.sub}>{back}</Text> : null}
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <View style={styles.headText}>
          <Text style={styles.title} accessibilityRole="header">
            {app === 'workouts'
              ? t('voiceLines.plan.workouts', 'Yesterday’s workout didn’t happen.')
              : t('voiceLines.plan.meditate', 'Yesterday’s sit didn’t happen.')}
          </Text>
          <Text style={styles.sub}>
            {t('voiceLines.after.question', 'What did {name} say?', { name: voiceInline(voiceName) })}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.close}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={t('voiceLines.plan.close', 'Not now')}
        >
          <Ionicons name="close" size={20} color={Colors.gray} />
        </TouchableOpacity>
      </View>
      <View style={styles.chips}>
        {VOICE_LINES.filter((l) => l.id !== 'other').map((l) => (
          <TouchableOpacity
            key={l.id}
            style={styles.chip}
            onPress={() => {
              setReply(t('voiceLines.lost', '“{line}.” It won that one.', { line: lineLabel({ line: l.id }) }));
              setBack(t('voiceLines.lost.back', 'Back at it?'));
              onSaid({ line: l.id });
            }}
            accessibilityRole="button"
          >
            <Text style={styles.chipText}>{t(`voiceLines.line.${l.id}`, l.label)}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <TouchableOpacity
        style={styles.real}
        onPress={() => {
          setReply(t('voiceLines.plan.fair', 'Fair enough.'));
          setBack(null);
          onRealReason();
        }}
        accessibilityRole="button"
      >
        <Copy id="voiceLines.plan.real" style={styles.realText}>
          It didn’t. Something real came up.
        </Copy>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: Colors.cardBg, borderRadius: BorderRadius.lg, padding: Spacing.md, gap: 14 },
  head: { flexDirection: 'row', alignItems: 'flex-start' },
  headText: { flex: 1, gap: 2 },
  title: { ...TextStyles.headline, color: Colors.dark },
  sub: { ...TextStyles.subhead, color: Colors.label2 },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginTop: -Spacing.sm, marginRight: -Spacing.sm },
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
  chipText: { ...TextStyles.subhead, color: Colors.dark },
  real: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  realText: { ...TextStyles.subhead, color: Colors.primary },
});
