import React, { useLayoutEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useNavigation } from '@react-navigation/native';
import { Colors, Spacing, TextStyles } from '../../constants/theme';
import { Button } from '../../components/common/Button';
import { Copy } from '../../components/common/Copy';
import { SegmentedControl } from '../../components/common/SegmentedControl';
import { NamePicker, VoiceBadge, WordsPicker, WordsPreview } from '../../components/voice/VoiceParts';
import { useAuth } from '../../context/AuthContext';
import { useCopy } from '../../context/CopyContext';
import {
  draftFromVoice,
  isDraftComplete,
  resetDraftPart,
  resolveVoice,
  saveVoice,
  VoiceDraft,
  voiceFromDraft,
  VoicePart,
} from '../../services/voice';
import type { SettingsNavigation } from '../../types/navigation';
import { showAlert } from '../../utils/alert';

// =============================================================================
// SETTINGS → YOUR VOICE (Lab switch `voice`). The same three choices as
// onboarding, one at a time, with "Back to default" on each. Save writes all
// three; nothing is saved until then.
// =============================================================================

export const YourVoiceScreen: React.FC = () => {
  const t = useCopy();
  const navigation = useNavigation<SettingsNavigation>();
  const tabBarHeight = useBottomTabBarHeight();
  const { user, userProfile, refreshProfile } = useAuth();
  const [saved] = useState(() => resolveVoice(userProfile));
  const [draft, setDraft] = useState<VoiceDraft>(() => draftFromVoice(saved));
  const [part, setPart] = useState<VoicePart>('name');
  const [saving, setSaving] = useState(false);

  const voice = voiceFromDraft(draft);
  const changed = JSON.stringify(voice) !== JSON.stringify(saved);
  const complete = isDraftComplete(draft);
  const startQuestion = t('voice.start.title', 'How hard was it to start?');
  const keepQuestion = t('voice.keepGoing.title', 'How hard was it to keep going?');

  useLayoutEffect(() => {
    navigation.setOptions({ headerShown: true, title: t('voice.settings.title', 'Your voice') });
  }, [navigation, t]);

  const save = async () => {
    if (!user || saving) return;
    setSaving(true);
    try {
      await saveVoice(user.uid, draft);
      await refreshProfile();
      navigation.goBack();
    } catch (e) {
      console.warn('Your voice: could not save', e);
      showAlert(t('voice.saveFailed.title', 'Couldn’t save'), t('voice.saveFailed.body', 'Please try again.'));
      setSaving(false);
    }
  };

  return (
    <View style={styles.root}>
      <ScrollView
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={[styles.content, { paddingBottom: tabBarHeight + Spacing.lg }]}
        keyboardShouldPersistTaps="handled"
      >
        <SegmentedControl
          options={[
            { value: 'name', label: t('voice.tab.name', 'Name') },
            { value: 'start', label: t('voice.tab.start', 'Starting') },
            { value: 'keepGoing', label: t('voice.tab.keepGoing', 'Keeping going') },
          ]}
          value={part}
          onChange={(v) => setPart(v as VoicePart)}
          accessibilityLabel={t('voice.tab.label', 'What to change')}
        />

        {part === 'name' ? (
          <>
            <VoiceBadge card name={voice.name || '…'} />
            <View style={styles.head}>
              <Copy id="voice.name.title" style={styles.title}>What do you call it?</Copy>
              <Copy id="voice.name.sub" style={styles.sub}>The voice that says skip it today.</Copy>
            </View>
            <NamePicker value={draft.name} onChange={(name) => setDraft({ ...draft, name })} />
          </>
        ) : (
          <>
            <View style={styles.head}>
              <Text style={styles.title}>{part === 'start' ? startQuestion : keepQuestion}</Text>
              <Copy id={`voice.${part}.sub`} style={styles.sub}>
                {part === 'start' ? 'Pick the words you’ll tap, from easiest (1) to hardest (3).' : 'Same idea, for once you’re in it.'}
              </Copy>
            </View>
            <WordsPicker kind={part} value={draft[part]} onChange={(words) => setDraft({ ...draft, [part]: words })} />
            <WordsPreview
              title={part === 'start' ? startQuestion : keepQuestion}
              words={voice[part].map((w) => w || '…')}
            />
          </>
        )}

        <TouchableOpacity
          style={styles.reset}
          onPress={() => setDraft(resetDraftPart(draft, part))}
          accessibilityRole="button"
        >
          <Copy id="voice.reset" style={styles.resetText}>Back to default</Copy>
        </TouchableOpacity>

        <Copy id="voice.private" style={styles.note}>
          Only you see these. A pod sees the standard words, and notifications never use yours.
        </Copy>
        {!complete && (
          <Copy id="voice.incomplete" style={styles.note}>
            Fill in your own words, or pick a set, to save.
          </Copy>
        )}
        <Button
          title={t('voice.save', 'Save')}
          variant="secondary"
          onPress={save}
          disabled={!changed || !complete || saving}
          loading={saving}
        />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.lightGray },
  content: { padding: Spacing.md, gap: Spacing.md },
  head: { gap: 4 },
  title: { ...TextStyles.title2, color: Colors.dark },
  sub: { ...TextStyles.callout, color: Colors.label2 },
  reset: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' },
  resetText: { ...TextStyles.body, color: Colors.primary },
  note: { ...TextStyles.footnote, color: Colors.gray },
});
