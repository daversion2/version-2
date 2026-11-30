import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { BorderRadius, Colors, EffortColors, Spacing, TextStyles } from '../../constants/theme';
import { useCopy } from '../../context/CopyContext';
import type { VoiceLineId } from '../../data/voiceLines';
import { lineLabel, VoiceArgument, voiceInline, voiceOpening } from '../../services/voiceLines';
import { buildLineDetail, buildVoiceReport, LineRecord, MIN_FOR_LINE } from '../../services/voiceReport';
import { formatRelativeDay } from '../../utils/date';
import { BottomSheet } from '../common/BottomSheet';
import { Copy } from '../common/Copy';

// =============================================================================
// WHAT THE VOICE SAYS, reported (Lab switch `voiceReport`; docs/voice-lines.md
// step 5). Everything it claims is decided in services/voiceReport.ts. Mockup:
// https://claude.ai/artifact/WR8M2sCHY15WhcE2Jxp918. Teal = you went, grey =
// it won, always with the numbers beside them.
// =============================================================================

interface Props {
  /** Only the arguments that count (voiceLines.countedArguments). */
  counted: VoiceArgument[];
  today: string;
  /** Their name for the voice; absent = the pull. */
  voiceName?: string;
}

/** Rows of the early list. */
const RECENT = 10;

export const VoiceReportCard: React.FC<Props> = ({ counted, today, voiceName }) => {
  const t = useCopy();
  const [open, setOpen] = useState<VoiceLineId | null>(null);
  const report = buildVoiceReport(counted, today);
  const name = { name: voiceInline(voiceName) };

  return (
    <View style={styles.card}>
      <Text style={styles.kicker}>{t('voiceReport.title', 'What {name} says', name)}</Text>

      {report.state !== 'full' ? (
        <>
          <Text style={styles.headline} accessibilityRole="header">
            {report.headline}
          </Text>
          <Copy id="voiceReport.early.note" style={styles.sub} vars={{ min: MIN_FOR_LINE }}>
            {'Pick what it says when you start something, and this keeps the score. A line needs {min} before it gets a record.'}
          </Copy>
          {report.recent.length > 0 ? (
            <View>
              {report.recent.slice(0, RECENT).map((a, i) => (
                <View key={a.id} style={[styles.recentRow, i > 0 && styles.divider]}>
                  <View style={[styles.dot, a.outcome === 'went' ? styles.went : styles.lost]} />
                  <Text style={styles.recentText}>“{lineLabel(a)}”</Text>
                  <Text style={styles.small}>
                    {a.outcome === 'went' ? t('voiceReport.went', 'Went') : t('voiceReport.won', 'It won')} ·{' '}
                    {formatRelativeDay(a.date)}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
        </>
      ) : (
        <>
          <View style={styles.score}>
            <View>
              <Text style={[styles.number, { color: Colors.primary }]}>{report.went}</Text>
              <Copy id="voiceReport.you" style={styles.sub}>
                You
              </Copy>
            </View>
            <View>
              <Text style={styles.number}>{report.lost}</Text>
              <Text style={styles.sub}>{voiceOpening(voiceName)}</Text>
            </View>
          </View>
          {report.most ? (
            <Copy id="voiceReport.most" style={styles.headline}>
              Most of the time.
            </Copy>
          ) : null}
          <Copy id="voiceReport.from" style={styles.small} vars={{ n: report.total }}>
            {'From the {n} you logged in the last 90 days.'}
          </Copy>

          <View style={styles.rule} />
          <Text style={styles.headline} accessibilityRole="header">
            {report.headline}
          </Text>
          <View style={styles.lines}>
            {report.lines.map((l) => (
              <LineRow key={l.line} record={l} max={report.lines[0].n} onPress={() => setOpen(l.line)} />
            ))}
          </View>
          <View style={styles.key}>
            <Key style={styles.went} label={t('voiceReport.key.went', 'You went')} />
            <Key style={styles.lost} label={t('voiceReport.key.won', 'It won')} />
          </View>

          {report.also.length > 0 ? (
            <>
              <View style={styles.rule} />
              {report.also.map((s) => (
                <Text key={s} style={styles.also}>
                  {s}
                </Text>
              ))}
            </>
          ) : null}
        </>
      )}

      <LineSheet counted={counted} today={today} line={open} onClose={() => setOpen(null)} voiceName={voiceName} />
    </View>
  );
};

const Key: React.FC<{ style: object; label: string }> = ({ style, label }) => (
  <View style={styles.keyItem}>
    <View style={[styles.keySwatch, style]} />
    <Text style={styles.keyText}>{label}</Text>
  </View>
);

const LineRow: React.FC<{ record: LineRecord; max: number; onPress: () => void }> = ({ record, max, onPress }) => {
  const t = useCopy();
  const count = t('voiceReport.row', 'went {went} of {n}', { went: record.went, n: record.n });
  return (
    <TouchableOpacity
      style={styles.line}
      onPress={onPress}
      activeOpacity={0.6}
      accessibilityRole="button"
      accessibilityLabel={`${record.label}, ${count}`}
    >
      <View style={styles.lineHead}>
        <Text style={styles.lineLabel}>“{record.label}”</Text>
        <Text style={styles.lineCount}>{count}</Text>
      </View>
      <View style={[styles.bar, styles.lost, { width: `${Math.max(8, Math.round((record.n / max) * 100))}%` }]}>
        <View style={[styles.barFill, styles.went, { width: `${Math.round((record.went / record.n) * 100)}%` }]} />
      </View>
    </TouchableOpacity>
  );
};

/** One line: every time, and when it says it. */
const LineSheet: React.FC<{
  counted: VoiceArgument[];
  today: string;
  line: VoiceLineId | null;
  onClose: () => void;
  voiceName?: string;
}> = ({ counted, today, line, onClose, voiceName }) => {
  const t = useCopy();
  const detail = line ? buildLineDetail(counted, today, line) : null;
  if (!detail) return null;
  const { record, times, patterns } = detail;
  return (
    <BottomSheet visible onClose={onClose}>
      <View style={styles.sheet}>
        <View>
          <Text style={styles.sub}>{t('voiceReport.detail.when', 'When {name} says', { name: voiceInline(voiceName) })}</Text>
          <Text style={styles.sheetTitle} accessibilityRole="header">
            “{record.label}”
          </Text>
        </View>
        <Text style={styles.headline}>
          {record.n === 1
            ? record.went
              ? t('voiceReport.detail.onceWent', 'Once. You went.')
              : t('voiceReport.detail.onceLost', 'Once. It won.')
            : t('voiceReport.detail.record', 'You went {went} of {n}.', { went: record.went, n: record.n })}
        </Text>
        <View
          style={styles.squares}
          accessible
          accessibilityLabel={times.map((a) => (a.outcome === 'went' ? 'went' : 'it won')).join(', ')}
        >
          {times.map((a) => (
            <View key={a.id} style={[styles.square, a.outcome === 'went' ? styles.went : styles.lost]} />
          ))}
        </View>
        {times.length > 1 ? (
          <View style={styles.ends}>
            <Text style={styles.small}>{formatRelativeDay(times[0].date)}</Text>
            <Text style={styles.small}>{formatRelativeDay(times[times.length - 1].date)}</Text>
          </View>
        ) : null}
        {patterns.map((p) => (
          <Text key={p} style={styles.also}>
            {p}
          </Text>
        ))}
        {record.thin ? (
          <Copy id="voiceReport.detail.thin" style={styles.small}>
            Too few to say more yet.
          </Copy>
        ) : null}
      </View>
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: Colors.cardBg, borderRadius: BorderRadius.lg, padding: 20, gap: 14 },
  kicker: { ...TextStyles.caption, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase', color: Colors.primary },
  headline: { ...TextStyles.title3, fontWeight: '700', color: Colors.dark },
  sub: { ...TextStyles.subhead, color: Colors.label2 },
  small: { ...TextStyles.footnote, color: Colors.gray },
  score: { flexDirection: 'row', gap: Spacing.xl },
  number: { ...TextStyles.largeTitle, fontSize: 44, lineHeight: 52, color: Colors.label2 },
  rule: { height: StyleSheet.hairlineWidth, backgroundColor: Colors.separator },
  went: { backgroundColor: EffortColors[3] },
  lost: { backgroundColor: Colors.separator },

  lines: { gap: 6 },
  line: { gap: 6, minHeight: 44, justifyContent: 'center' },
  lineHead: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.sm },
  lineLabel: { ...TextStyles.subhead, color: Colors.dark, flex: 1 },
  lineCount: { ...TextStyles.subhead, color: Colors.label2 },
  bar: { height: 12, borderRadius: 6, overflow: 'hidden' },
  barFill: { height: '100%' },
  key: { flexDirection: 'row', gap: Spacing.md },
  keyItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  keySwatch: { width: 12, height: 12, borderRadius: 3 },
  keyText: { ...TextStyles.caption, color: Colors.label2 },
  also: { ...TextStyles.callout, color: Colors.dark },

  recentRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: Colors.separator },
  dot: { width: 12, height: 12, borderRadius: 3 },
  recentText: { ...TextStyles.subhead, color: Colors.dark, flex: 1 },

  sheet: { gap: 14, paddingBottom: Spacing.sm },
  sheetTitle: { ...TextStyles.title1, color: Colors.dark },
  squares: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  square: { width: 30, height: 30, borderRadius: 7 },
  ends: { flexDirection: 'row', justifyContent: 'space-between' },
});
