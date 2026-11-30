import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppColors, BorderRadius, Colors, EffortColors, Spacing, TextStyles } from '../../constants/theme';
import { useCopy } from '../../context/CopyContext';
import { Copy } from '../common/Copy';
import { MIN_RATED_FOR_RECEIPTS, OfferId, offersOn, Receipts, WallDay } from '../../services/receipts';
import { moreLine, TurnedUp, turnedUpLine } from '../../services/turnedUp';

// =============================================================================
// YOUR RECEIPTS (Lab switch `receipts`; docs/voice-and-receipts.md). Three
// states: a month, "suspiciously comfortable", and too early. Everything it
// says is decided in services/receipts.ts. Mockup:
// https://claude.ai/artifact/D4M8aUfpeyAuEWDt9b47gX. "Turned it up" is
// services/turnedUp.ts.
// =============================================================================

interface Props {
  receipts: Receipts;
  turnedUp: TurnedUp;
  userId: string;
  today: string;
  /** The words for a start rated 1 / 2 / 3: the wall's key. */
  words: readonly string[];
  onOffer: (id: OfferId) => void;
}

const DAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const dismissedKey = (userId: string) => `receipts_not_this_week:${userId}`;

export const ReceiptsCard: React.FC<Props> = ({ receipts, turnedUp, userId, today, words, onOffer }) => {
  const t = useCopy();
  const { state, headline, sub, wall, rated, findings, hardStarts, offers } = receipts;
  const monthName = new Date(`${today}T12:00:00`).toLocaleDateString(undefined, { month: 'long' });

  // "Not this week": on this phone only, so nothing is written to the account.
  // undefined = not read yet, so the offers don't flash before they're hidden.
  const [dismissedOn, setDismissedOn] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    let live = true;
    AsyncStorage.getItem(dismissedKey(userId))
      .then((v) => live && setDismissedOn(v))
      .catch(() => live && setDismissedOn(null));
    return () => {
      live = false;
    };
  }, [userId]);
  const notThisWeek = () => {
    setDismissedOn(today);
    AsyncStorage.setItem(dismissedKey(userId), today).catch(() => {});
  };
  const showOffers = offers.length > 0 && dismissedOn !== undefined && offersOn(dismissedOn, today);

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Text style={styles.month}>{monthName}</Text>
        <Text style={styles.headline} accessibilityRole="header">
          {headline}
        </Text>
        {sub ? <Text style={styles.sub}>{sub}</Text> : null}
      </View>

      <View style={styles.wallBlock}>
        <View style={styles.grid} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {DAY_LETTERS.map((d, i) => (
            <View key={`h${i}`} style={styles.cell}>
              <Text style={styles.dayLetter}>{d}</Text>
            </View>
          ))}
          {Array.from({ length: wall.lead }, (_, i) => (
            <View key={`b${i}`} style={styles.cell} />
          ))}
          {wall.days.map((d) => (
            <View key={d.n} style={styles.cell}>
              <Square day={d} />
            </View>
          ))}
        </View>
        {state !== 'early' ? (
          <View style={styles.key}>
            {([1, 2, 3] as const).map((level) => (
              <View key={level} style={styles.keyItem}>
                <View style={[styles.keySwatch, { backgroundColor: EffortColors[level] }]} />
                <Text style={styles.keyText}>{words[level - 1]}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>

      {state === 'early' ? (
        <View style={styles.progressBlock}>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${Math.round((rated / MIN_RATED_FOR_RECEIPTS) * 100)}%` }]} />
          </View>
          <Copy id="receipts.early.count" style={styles.small} vars={{ n: rated, min: MIN_RATED_FOR_RECEIPTS }}>
            {'{n} of {min} rated sessions'}
          </Copy>
        </View>
      ) : null}

      {findings.length > 0 ? (
        <>
          <View style={styles.rule} />
          <View style={styles.findings}>
            <Copy id="receipts.findings.title" style={styles.sectionTitle} accessibilityRole="header">
              Where you went looking for it
            </Copy>
            {findings.map((f) => (
              <View key={f.kind} style={styles.finding}>
                <View style={[styles.dot, { backgroundColor: f.app ? AppColors[f.app] : Colors.dark }]} />
                <Text style={styles.findingText}>{f.text}</Text>
              </View>
            ))}
            <Copy id="receipts.findings.window" style={styles.small}>
              From your ratings over the last 90 days.
            </Copy>
          </View>
        </>
      ) : null}

      {state !== 'early' && turnedUp.count > 0 ? (
        <>
          <View style={styles.rule} />
          <View style={styles.turnedUp}>
            <Copy id="receipts.up.title" style={styles.sectionTitle} accessibilityRole="header">
              Turned it up
            </Copy>
            <Text style={styles.turnedUpText}>{turnedUpLine(turnedUp.count)}</Text>
            <View style={styles.chips}>
              {turnedUp.chips.map((c) => (
                <View key={c.key} style={[styles.chip, { backgroundColor: AppColors[c.app] + '1F' }]}>
                  <Text style={styles.chipText}>{c.text}</Text>
                </View>
              ))}
              {turnedUp.more > 0 ? <Text style={styles.chipMore}>{moreLine(turnedUp.more)}</Text> : null}
            </View>
          </View>
        </>
      ) : null}

      {state === 'month' ? (
        <View style={styles.hardRow}>
          <Copy id="receipts.hardStarts.label" style={styles.hardLabel}>
            Hard starts
          </Copy>
          <Copy
            id="receipts.hardStarts.value"
            style={styles.hardValue}
            boldStyle={styles.hardNumber}
            vars={{ now: hardStarts.thisMonth, last: hardStarts.lastMonth }}
          >
            {'**{now}** this month · {last} last month'}
          </Copy>
        </View>
      ) : null}

      {showOffers ? (
        <View style={styles.offers}>
          <Copy id="receipts.offers.title" style={styles.offersTitle} accessibilityRole="header">
            Turn something up?
          </Copy>
          {offers.map((o) => (
            <TouchableOpacity key={o.id} style={styles.offer} onPress={() => onOffer(o.id)} accessibilityRole="button">
              <Text style={styles.offerText}>{o.text}</Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity
            style={styles.notNow}
            onPress={notThisWeek}
            accessibilityRole="button"
            accessibilityLabel={t('receipts.offers.notThisWeek', 'Not this week')}
          >
            <Text style={styles.notNowText}>{t('receipts.offers.notThisWeek', 'Not this week')}</Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );
};

const Square: React.FC<{ day: WallDay }> = ({ day }) => {
  if (day.future) {
    return (
      <View style={[styles.square, styles.squareFuture]}>
        <Text style={[styles.squareText, { color: Colors.gray }]}>{day.n}</Text>
      </View>
    );
  }
  if (day.level === 0) {
    return (
      <View style={[styles.square, styles.squareEmpty]}>
        <Text style={[styles.squareText, { color: Colors.gray }]}>{day.n}</Text>
      </View>
    );
  }
  return (
    <View style={[styles.square, { backgroundColor: EffortColors[day.level] }]}>
      <Text style={[styles.squareText, { color: day.level === 3 ? EffortColors.onDark : EffortColors.onLight }]}>{day.n}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  card: { backgroundColor: Colors.cardBg, borderRadius: BorderRadius.lg, padding: 20, gap: 20 },
  head: { gap: 6 },
  month: { ...TextStyles.caption, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase', color: Colors.primary },
  headline: { ...TextStyles.title1, fontSize: 24, lineHeight: 30, color: Colors.dark },
  sub: { ...TextStyles.body, color: Colors.label2 },

  wallBlock: { gap: 10 },
  // Seven to a row, 3pt around each square.
  grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -3 },
  cell: { width: '14.28%', padding: 3 },
  dayLetter: { ...TextStyles.caption, fontWeight: '600', color: Colors.gray, textAlign: 'center' },
  square: { aspectRatio: 1, borderRadius: 8, paddingHorizontal: 5, paddingTop: 2 },
  squareEmpty: { backgroundColor: Colors.white, borderWidth: 1, borderColor: Colors.border },
  squareFuture: { borderWidth: 1, borderStyle: 'dashed', borderColor: Colors.border },
  squareText: { ...TextStyles.caption, fontSize: 10, lineHeight: 14, fontWeight: '600' },
  key: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, rowGap: 6 },
  keyItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  keySwatch: { width: 12, height: 12, borderRadius: 3 },
  keyText: { ...TextStyles.caption, color: Colors.label2 },

  progressBlock: { gap: 6 },
  track: { height: 8, borderRadius: 4, backgroundColor: Colors.fill, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 4, backgroundColor: Colors.primary },
  small: { ...TextStyles.footnote, color: Colors.gray },

  rule: { height: StyleSheet.hairlineWidth, backgroundColor: Colors.separator },
  findings: { gap: 14 },
  sectionTitle: { ...TextStyles.footnote, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase', color: Colors.gray },
  finding: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  dot: { width: 10, height: 10, borderRadius: 5, marginTop: 6 },
  findingText: { ...TextStyles.callout, flex: 1, color: Colors.dark },

  turnedUp: { gap: 12 },
  turnedUpText: { ...TextStyles.callout, color: Colors.dark },
  chips: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.sm },
  chip: { maxWidth: '100%', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16 },
  chipText: { ...TextStyles.footnote, color: Colors.dark },
  chipMore: { ...TextStyles.footnote, color: Colors.gray },

  hardRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: Spacing.md,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: Colors.lightGray,
  },
  hardLabel: { ...TextStyles.subhead, color: Colors.label2 },
  hardValue: { ...TextStyles.subhead, lineHeight: 28, color: Colors.dark },
  hardNumber: { fontSize: 20, fontWeight: '700' },

  offers: { gap: Spacing.sm, padding: Spacing.md, borderRadius: 12, backgroundColor: Colors.lightGray },
  offersTitle: { ...TextStyles.headline, fontWeight: '700', color: Colors.dark, marginBottom: 4 },
  offer: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.white,
  },
  offerText: { ...TextStyles.subhead, color: Colors.dark },
  notNow: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  notNowText: { ...TextStyles.subhead, color: Colors.primary },
});
