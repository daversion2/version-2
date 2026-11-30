import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BorderRadius, Colors, Fonts, FontSizes, Spacing } from '../../constants/theme';
import { DEFAULT_VOICE, VoiceDraft, voiceFromDraft } from '../../services/voice';
import { useCopy } from '../../context/CopyContext';
import { Copy } from '../common/Copy';
import { FadeRise } from '../common/FadeRise';
import { NamePicker, VoiceBadge, WordsPicker, WordsPreview } from '../voice/VoiceParts';
import { ob } from './onboardingStyles';

// =============================================================================
// ONBOARDING, WITH YOUR VOICE (Lab switch `voice`; services/onboardingSetup.ts
// has the order). Mockup: https://claude.ai/artifact/Cspb7ttZ3Ad5tTd9sERYQW.
// Every choice starts on its default, so tapping straight through works.
//
// One change from the mockup: it says "after each session, two taps", but a
// session started in the app asks how hard it is to start as you start. So
// these say "each session".
// =============================================================================

/** What the app is: the pull, the override, the two taps. */
export const OnboardingVoiceWhat: React.FC = () => (
  <View style={styles.center}>
    <FadeRise>
      <Copy id="onboarding.voice.what.eyebrow" style={ob.eyebrow}>
        {'Neuro-Nudge'}
      </Copy>
      <Copy id="onboarding.voice.what.headline" style={ob.headline} boldStyle={ob.headlineAccent}>
        {'That “I don’t want to” is **the pull of comfort.**'}
      </Copy>
      <Copy id="onboarding.voice.what.body" style={ob.body} boldStyle={ob.bodyStrong}>
        {'Before anything hard, your brain predicts what it will cost, and you feel it as a pull toward the easy option. Your phone, feed and couch are built to make giving in automatic.'}
      </Copy>
      <Copy id="onboarding.voice.what.override" style={ob.body} boldStyle={ob.bodyStrong}>
        {'**Doing it anyway? That’s your override.**'}
      </Copy>
    </FadeRise>
    <FadeRise delay={400}>
      <View style={styles.points}>
        <Point n={1}>
          <Copy id="onboarding.voice.what.point1" style={styles.pointText}>
            {'Track workouts, meditation and the things you keep putting off.'}
          </Copy>
        </Point>
        <Point n={2}>
          <Copy id="onboarding.voice.what.point2" style={styles.pointText}>
            {'Each session, two taps: how hard was it to start, and how hard was it to keep going?'}
          </Copy>
        </Point>
        <Point n={3}>
          <Copy id="onboarding.voice.what.point3" style={styles.pointText}>
            {'Hard days count more.'}
          </Copy>
        </Point>
      </View>
    </FadeRise>
  </View>
);

const Point: React.FC<{ n: number; children: React.ReactNode }> = ({ n, children }) => (
  <View style={styles.point}>
    <View style={styles.pointDot}>
      <Text style={styles.pointNumber}>{n}</Text>
    </View>
    {children}
  </View>
);

/** What you're about to choose, and where the words go. */
export const OnboardingVoiceChoose: React.FC = () => {
  const t = useCopy();
  return (
    <View>
      <FadeRise>
        <Copy id="onboarding.voice.choose.eyebrow" style={ob.eyebrow}>
          {'Make it yours'}
        </Copy>
        <Copy id="onboarding.voice.choose.headline" style={ob.headline}>
          {'Most people have a name for that voice.'}
        </Copy>
        <Copy id="onboarding.voice.choose.body" style={ob.body}>
          {'Pick yours, then pick the words you’ll tap to rate it. It takes a minute.'}
        </Copy>
      </FadeRise>
      <FadeRise delay={250}>
        <WordsPreview
          kicker={t('onboarding.voice.choose.when', 'Every session')}
          title={t('voice.start.title', 'How hard was it to start?')}
          words={DEFAULT_VOICE.start}
          note={t('onboarding.voice.choose.note', 'This is where your words show up.')}
        />
        <View style={styles.list}>
          <Copy id="onboarding.voice.choose.three" style={styles.listTitle}>
            {'Three quick choices'}
          </Copy>
          <Copy id="onboarding.voice.choose.item1" style={styles.listItem}>
            {'1 · What you call the voice'}
          </Copy>
          <Copy id="onboarding.voice.choose.item2" style={styles.listItem}>
            {'2 · Your words for starting'}
          </Copy>
          <Copy id="onboarding.voice.choose.item3" style={styles.listItem}>
            {'3 · Your words for keeping going'}
          </Copy>
        </View>
        <Copy id="onboarding.voice.choose.later" style={ob.helper}>
          {'You can change any of it later in Settings.'}
        </Copy>
      </FadeRise>
    </View>
  );
};

interface PickProps {
  draft: VoiceDraft;
  onChange: (draft: VoiceDraft) => void;
}

const Step: React.FC<{ n: number }> = ({ n }) => (
  <Copy id="onboarding.voice.step" style={ob.eyebrow} vars={{ n }}>
    {'{n} of 3'}
  </Copy>
);

export const OnboardingVoiceName: React.FC<PickProps> = ({ draft, onChange }) => (
  <View>
    <Step n={1} />
    <Copy id="voice.name.title" style={ob.headline}>
      {'What do you call it?'}
    </Copy>
    <Copy id="voice.name.sub" style={ob.body}>
      {'The voice that says skip it today.'}
    </Copy>
    <NamePicker value={draft.name} onChange={(name) => onChange({ ...draft, name })} />
  </View>
);

export const OnboardingVoiceStart: React.FC<PickProps> = ({ draft, onChange }) => (
  <View>
    <Step n={2} />
    <Copy id="voice.start.title" style={ob.headline}>
      {'How hard was it to start?'}
    </Copy>
    <Copy id="voice.start.sub" style={ob.body}>
      {'Pick the words you’ll tap, from easiest (1) to hardest (3).'}
    </Copy>
    <WordsPicker kind="start" value={draft.start} onChange={(start) => onChange({ ...draft, start })} />
  </View>
);

export const OnboardingVoiceKeep: React.FC<PickProps> = ({ draft, onChange }) => (
  <View>
    <Step n={3} />
    <Copy id="voice.keepGoing.title" style={ob.headline}>
      {'How hard was it to keep going?'}
    </Copy>
    <Copy id="voice.keepGoing.sub" style={ob.body}>
      {'Same idea, for once you’re in it.'}
    </Copy>
    <WordsPicker kind="keepGoing" value={draft.keepGoing} onChange={(keepGoing) => onChange({ ...draft, keepGoing })} />
  </View>
);

/** The voice and both rating questions, filled in. */
export const OnboardingVoiceSet: React.FC<{ draft: VoiceDraft }> = ({ draft }) => {
  const t = useCopy();
  const voice = voiceFromDraft(draft);
  return (
    <View style={styles.set}>
      <Copy id="onboarding.voice.set.headline" style={styles.setHeadline}>
        {'You’re set.'}
      </Copy>
      <VoiceBadge name={voice.name} />
      <WordsPreview title={t('voice.start.title', 'How hard was it to start?')} words={voice.start} />
      <WordsPreview title={t('voice.keepGoing.title', 'How hard was it to keep going?')} words={voice.keepGoing} />
      <Copy id="onboarding.voice.set.later" style={ob.helper}>
        {'Change any of it in Settings › Your voice.'}
      </Copy>
    </View>
  );
};

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', paddingVertical: Spacing.md },
  points: { gap: 14, padding: 18, borderRadius: BorderRadius.lg, backgroundColor: Colors.lightGray },
  point: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  pointDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pointNumber: { fontFamily: Fonts.secondaryBold, fontSize: FontSizes.xs, color: Colors.white },
  pointText: { flex: 1, fontFamily: Fonts.secondary, fontSize: FontSizes.md, lineHeight: 22, color: Colors.dark },
  list: { gap: Spacing.sm, marginVertical: Spacing.md },
  listTitle: { fontFamily: Fonts.secondaryBold, fontSize: FontSizes.md, color: Colors.dark },
  listItem: { fontFamily: Fonts.secondary, fontSize: FontSizes.md, color: Colors.label2 },
  set: { gap: Spacing.md },
  setHeadline: { ...ob.headline, marginBottom: 0 },
});
