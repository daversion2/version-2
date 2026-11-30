import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { CommonActions, useFocusEffect, useNavigation } from '@react-navigation/native';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Calendar, DateData } from 'react-native-calendars';
import { AppColors, BorderRadius, Colors, Fonts, Spacing, TextStyles } from '../../constants/theme';
import { useAuth } from '../../context/AuthContext';
import type { ProgressNavigation } from '../../types/navigation';
import type { CompletionLog } from '../../types';
import type { TodayAppId } from '../../services/appCheckins';
import {
  appSessionsByDay,
  DayAppSessions,
  getCompletionLogs,
  getProgressVersion,
  progressNeedsReload,
  ProgressLoadStamp,
  rememberDaySessions,
  showedUpDays,
} from '../../services/progress';
import { buildFrictionOverview, FrictionOverview } from '../../services/frictionCapacity';
import { appHistory, HistoryRange, historyDays } from '../../services/appHistory';
import { HomeAppData, loadHomeAppData } from '../../services/homeDashboardLoad';
import { getTodayString } from '../../utils/date';
import { useScreenIntro } from '../../hooks/useScreenIntro';
import { ScreenIntro } from '../../components/common/ScreenIntro';
import { Button } from '../../components/common/Button';
import { Copy } from '../../components/common/Copy';
import { useCopy } from '../../context/CopyContext';
import { LargeTitle } from '../../components/common/LargeTitle';
import { ListGroup, ListRow } from '../../components/common/ListGroup';
import { TopScrim } from '../../components/common/TopScrim';
import { MiniBars } from '../../components/common/MiniBars';
import { SegmentedControl } from '../../components/common/SegmentedControl';
import { ReceiptsCard } from '../../components/progress/ReceiptsCard';
import { VoiceReportCard } from '../../components/progress/VoiceReportCard';
import { countedArguments, listArguments, VoiceArgument } from '../../services/voiceLines';
import { REPORT_DAYS } from '../../services/voiceReport';
import { addDays } from '../../services/habitSchedule';
import { AppGoalsSheet } from '../../components/appSetup/AppGoalsSheet';
import { useLab } from '../../hooks/useLab';
import { useVoice } from '../../hooks/useVoice';
import { START_LEVELS } from '../../constants/resistance';
import { buildReceipts, OfferId, ratedSessions, RatedSession } from '../../services/receipts';
import { defaultUnit } from '../../services/hotcoldMath';
import { phoneLocale } from '../../utils/locale';
import { buildTurnedUp } from '../../services/turnedUp';
import type { HotColdSession, TempUnit } from '../../types/hotcold';
import type { AvoidanceTask } from '../../types/avoidance';
import { DEFAULT_VOICE } from '../../services/voice';
import { getHotColdPrefs, listHotColdSessions } from '../../services/labHotCold';
import { listAvoidanceTasks } from '../../services/labAvoidance';
import { FrictionCard } from '../../components/progress/FrictionCard';
import { PhaseHighlightCard } from '../../components/progress/PhaseHighlightCard';
import { APP_TITLES } from '../../components/homeRedesign/TodayView';
import { isTodayAppHidden } from '../../services/hiddenApps';

// =============================================================================
// PROGRESS, REDESIGNED (Lab → "Apple-style redesign"; canvas "Progress").
// Friction first, then a longer history per app (founder decision D2), then
// the Workouts phase card and the calendar of days you showed up. The old
// screen's totals row and activity trend counted habit check-ins, so they're
// gone here; XP lives on Today.
// =============================================================================

// Apps hidden from everyone (services/hiddenApps.ts) leave History too.
const APP_ORDER: TodayAppId[] = (['meditate', 'workouts', 'meals'] as TodayAppId[]).filter((id) => !isTodayAppHidden(id));
const RANGES: { value: HistoryRange; label: string }[] = [
  { value: 'week', label: 'W' },
  { value: 'month', label: 'M' },
  { value: 'sixMonths', label: '6M' },
];

export const ProgressRedesignScreen: React.FC = () => {
  const { user } = useAuth();
  const navigation = useNavigation<ProgressNavigation>();
  const t = useCopy();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useBottomTabBarHeight();
  const intro = useScreenIntro('progress');
  useLayoutEffect(() => navigation.setOptions({ headerShown: false }), [navigation]);

  const [range, setRange] = useState<HistoryRange>('month');
  const [apps, setApps] = useState<HomeAppData | null>(null);
  const [friction, setFriction] = useState<FrictionOverview | null>(null);
  const [logs, setLogs] = useState<CompletionLog[]>([]);
  const [sessionDays, setSessionDays] = useState<Map<string, DayAppSessions>>(new Map());
  // Your receipts (Lab): in place of the friction chart, with its own two reads.
  const receiptsOn = useLab('receipts');
  const voice = useVoice();
  const [receiptSessions, setReceiptSessions] = useState<RatedSession[] | null>(null);
  const [receiptExtras, setReceiptExtras] = useState<{
    hotCold: HotColdSession[];
    avoidance: AvoidanceTask[];
    tempUnit: TempUnit;
  } | null>(null);
  // What the voice says, reported (Lab).
  const voiceReportOn = useLab('voiceReport');
  const [voiceArgs, setVoiceArgs] = useState<VoiceArgument[] | null>(null);
  const [goalsOpen, setGoalsOpen] = useState(false);
  const [error, setError] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // When the screen last read, so a quick tab switch doesn't read the whole
  // history again (services/progress.ts, progressNeedsReload). The check-in
  // read stays all-time: the friction card's baselines need a habit's first
  // ratings, and the calendar pages back to any month.
  const stamp = useRef<ProgressLoadStamp | null>(null);
  const inFlight = useRef(false);

  const load = useCallback(async () => {
    if (!user || inFlight.current) return;
    inFlight.current = true;
    const version = getProgressVersion();
    try {
      const [appData, allLogs, hotCold, avoidance, hotColdPrefs, said] = await Promise.all([
        loadHomeAppData(user.uid, { mealsDays: historyDays('sixMonths') }),
        getCompletionLogs(user.uid),
        // A failed read here costs those sessions on the card, not the screen.
        receiptsOn
          ? listHotColdSessions(user.uid).catch((e) => (console.warn('Receipts: no Hot & Cold', e), []))
          : [],
        receiptsOn
          ? listAvoidanceTasks(user.uid).catch((e) => (console.warn('Receipts: no Avoidance', e), []))
          : [],
        receiptsOn
          ? getHotColdPrefs(user.uid, phoneLocale()).catch((e) => (console.warn('Receipts: no Hot & Cold unit', e), null))
          : null,
        voiceReportOn
          ? listArguments(user.uid, addDays(getTodayString(), -(REPORT_DAYS - 1))).catch(
              (e) => (console.warn('Voice report: could not load', e), [])
            )
          : null,
      ]);
      setVoiceArgs(said);
      // One read of the check-ins serves the friction card and the calendar.
      const byDay = appSessionsByDay(appData, allLogs);
      rememberDaySessions(user.uid, byDay);
      setApps(appData);
      setLogs(allLogs);
      setSessionDays(byDay);
      setFriction(buildFrictionOverview(allLogs, getTodayString()));
      setReceiptExtras(
        receiptsOn ? { hotCold, avoidance, tempUnit: hotColdPrefs?.unit ?? defaultUnit(phoneLocale()) } : null
      );
      setReceiptSessions(receiptsOn ? ratedSessions({ logs: allLogs, hotCold, avoidance }) : null);
      setError(false);
      stamp.current = { userId: user.uid, at: Date.now(), version };
    } catch (e) {
      console.warn('Progress: could not load:', e);
      setError(true);
    } finally {
      inFlight.current = false;
    }
  }, [user, receiptsOn, voiceReportOn]);

  // Flipping the switch needs the other reads.
  useEffect(() => {
    stamp.current = null;
  }, [receiptsOn, voiceReportOn]);

  useFocusEffect(
    useCallback(() => {
      if (user && progressNeedsReload(stamp.current, user.uid, Date.now())) load();
    }, [user, load])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const retry = () => {
    setError(false);
    load();
  };

  // A dot on every day you showed up — the days Today's streak counts (a
  // session, rated or not, or meals logged) plus any day with a check-in.
  // Tapping a day opens it.
  const marked = useMemo(() => {
    const out: Record<string, { marked: boolean; dotColor: string }> = {};
    for (const d of showedUpDays(sessionDays.keys(), logs)) out[d] = { marked: true, dotColor: Colors.secondary };
    return out;
  }, [sessionDays, logs]);
  // Standard words while Your voice is off, so the key matches the rating sheet.
  const startWords = useMemo(() => voice?.start ?? START_LEVELS.map((l) => l.anchor), [voice]);
  const receipts = useMemo(
    () =>
      receiptsOn && receiptSessions && apps
        ? buildReceipts(receiptSessions, {
            today: apps.today,
            voiceName: voice?.name ?? DEFAULT_VOICE.name,
            hardWord: startWords[2],
            workoutsGoal: apps.workoutsGoal,
          })
        : null,
    [receiptsOn, receiptSessions, apps, voice, startWords]
  );
  const turnedUp = useMemo(
    () =>
      apps && receiptExtras
        ? buildTurnedUp({
            today: apps.today,
            meditate: apps.meditateSessions,
            hotCold: receiptExtras.hotCold,
            tempUnit: receiptExtras.tempUnit,
            workouts: apps.workoutSessions,
            exercisesById: apps.exercisesById,
            weightUnit: apps.unit,
            avoidance: receiptExtras.avoidance,
            sessionDays,
            goals: { meditate: apps.meditateGoal, workouts: apps.workoutsGoal },
          })
        : null,
    [apps, receiptExtras, sessionDays]
  );
  const counted = useMemo(() => {
    if (!voiceArgs) return null;
    const datesOf = (app: 'workouts' | 'meditate') =>
      [...sessionDays].filter(([, counts]) => (counts[app] ?? 0) > 0).map(([date]) => date);
    return countedArguments(voiceArgs, { workouts: datesOf('workouts'), meditate: datesOf('meditate') });
  }, [voiceArgs, sessionDays]);
  const onOffer = (id: OfferId) => {
    if (id === 'goal') setGoalsOpen(true);
    else navigation.dispatch(CommonActions.navigate({ name: id === 'sit' ? 'MeditateApp' : 'AvoidanceApp' }));
  };
  const closeGoals = () => {
    setGoalsOpen(false);
    load();
  };

  const onDayPress = (day: DateData) => navigation.navigate('DayDetail', { date: day.dateString });

  return (
    <View style={styles.root}>
      <ScrollView
        style={styles.screen}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + Spacing.sm,
            paddingBottom: tabBarHeight + Spacing.lg,
          },
        ]}
      >
        <LargeTitle title={t('progress.screen.title', 'Progress')} onInfo={intro.reopen} />

        {!apps || !friction ? (
          <View style={styles.loading}>
            {error ? (
              <View style={styles.errorBox}>
                <Copy id="progress.screen.error" style={styles.muted}>
                  Couldn’t load your progress. Check your connection and try again.
                </Copy>
                <Button title={t('progress.screen.tryAgain', 'Try again')} variant="outline" onPress={retry} />
              </View>
            ) : (
              <ActivityIndicator color={Colors.primary} />
            )}
          </View>
        ) : (
          <>
            {receipts && turnedUp && user ? (
              <ReceiptsCard
                receipts={receipts}
                turnedUp={turnedUp}
                userId={user.uid}
                today={apps.today}
                words={startWords}
                onOffer={onOffer}
              />
            ) : (
              <FrictionCard overview={friction} bare />
            )}

            {voiceReportOn && counted ? (
              <VoiceReportCard counted={counted} today={apps.today} voiceName={voice?.name} />
            ) : null}

            <View style={styles.section}>
              <View style={styles.sectionHead}>
                <Copy id="progress.screen.history" style={styles.sectionTitle} accessibilityRole="header">
                  History
                </Copy>
                <SegmentedControl
                  options={RANGES}
                  value={range}
                  onChange={setRange}
                  accessibilityLabel="Time range"
                  style={styles.ranges}
                />
              </View>
              <ListGroup>
                {APP_ORDER.map((id) => {
                  const h = appHistory(id, apps, range);
                  return (
                    <ListRow
                      key={id}
                      title={APP_TITLES[id]}
                      subtitle={h.line}
                      right={<MiniBars values={h.buckets.map((b) => b.value)} color={AppColors[id]} />}
                      onPress={() =>
                        navigation.dispatch(
                          CommonActions.navigate({
                            name: 'Home',
                            params: {
                              screen: 'AppPage',
                              params: { appId: id },
                            },
                          })
                        )
                      }
                    />
                  );
                })}
              </ListGroup>
            </View>

            <PhaseHighlightCard refreshKey={logs.length} />

            <View style={styles.section}>
              <Copy id="progress.screen.daysShowedUp" style={styles.sectionTitle} accessibilityRole="header">
                Days you showed up
              </Copy>
              <View style={styles.card}>
                <Calendar
                  markedDates={marked}
                  onDayPress={onDayPress}
                  theme={{
                    calendarBackground: Colors.cardBg,
                    todayTextColor: Colors.secondary,
                    arrowColor: Colors.primary,
                    textDayFontFamily: Fonts.secondary,
                    textMonthFontFamily: Fonts.primaryBold,
                    textDayHeaderFontFamily: Fonts.secondary,
                  }}
                />
              </View>
            </View>
          </>
        )}
        <ScreenIntro intro={intro} />
      </ScrollView>
      <TopScrim />
      {receiptsOn ? <AppGoalsSheet visible={goalsOpen} mode="edit" onClose={closeGoals} /> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  screen: { flex: 1, backgroundColor: Colors.lightGray },
  content: { paddingHorizontal: Spacing.md, gap: 20 },
  loading: { paddingVertical: Spacing.xxl, alignItems: 'center' },
  muted: { ...TextStyles.subhead, color: Colors.gray, textAlign: 'center' },
  errorBox: { alignItems: 'center', gap: Spacing.md },
  section: { gap: 10 },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    ...TextStyles.title3,
    fontWeight: '700',
    color: Colors.dark,
    paddingHorizontal: 4,
  },
  ranges: { width: 168 },
  card: {
    backgroundColor: Colors.cardBg,
    borderRadius: BorderRadius.lg,
    padding: Spacing.sm,
    overflow: 'hidden',
  },
});
