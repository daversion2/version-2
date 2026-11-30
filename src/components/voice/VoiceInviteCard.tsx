import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BorderRadius, Colors, Spacing, TextStyles } from '../../constants/theme';
import { useCopy } from '../../context/CopyContext';
import { Copy } from '../common/Copy';

/**
 * Today's one-time invite to name your voice, for accounts from before it was
 * in onboarding (Lab switch `voice`). Opening it or closing it is the last
 * time it shows; Settings → Your voice is always there.
 */
export const VoiceInviteCard: React.FC<{ onOpen: () => void; onClose: () => void }> = ({ onOpen, onClose }) => {
  const t = useCopy();
  return (
    <View style={styles.card}>
      <TouchableOpacity style={styles.main} onPress={onOpen} accessibilityRole="button">
        <Copy id="voice.invite.title" style={styles.title}>
          Most people have a name for that voice.
        </Copy>
        <Copy id="voice.invite.body" style={styles.body}>
          The one that says skip it today. Name yours, and pick the words you rate with.
        </Copy>
        <Copy id="voice.invite.action" style={styles.action}>
          Name it
        </Copy>
      </TouchableOpacity>
      <TouchableOpacity
        style={styles.close}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel={t('voice.invite.close', 'Not now')}
      >
        <Ionicons name="close" size={20} color={Colors.gray} />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  card: { flexDirection: 'row', backgroundColor: Colors.cardBg, borderRadius: BorderRadius.lg },
  main: { flex: 1, gap: 4, padding: Spacing.md, paddingRight: 0 },
  title: { ...TextStyles.headline, color: Colors.dark },
  body: { ...TextStyles.subhead, color: Colors.label2 },
  action: { ...TextStyles.subhead, fontWeight: '700', color: Colors.primary, marginTop: 4 },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
