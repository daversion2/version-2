import type { CatalogAppId } from '../data/appCatalog';
import { NavigatorScreenParams } from '@react-navigation/native';
import type { NativeStackScreenProps, NativeStackNavigationProp } from '@react-navigation/native-stack';
import type {
  Challenge,
  HabitActionPlan,
  HabitReminder,
  ActionType,
  TimeCategory,
  DailyReflection,
} from './index';
import type {
  MicroExerciseSessionState,
  MicroExerciseDefinition,
} from './microExercise';
import type { MicroExerciseTrigger } from './worksheets';
import type { WorkoutsLaunch } from './workouts';
import type { TodayAppId } from '../services/appCheckins';

// ============================================================================
// ROOT STACK
// ============================================================================

export type RootStackParamList = {
  Auth: NavigatorScreenParams<AuthStackParamList>;
  Onboarding: undefined;
  Main: NavigatorScreenParams<MainTabParamList>;
  /**
   * The Workouts mini-app (Lab), full screen over the tabs. `habitId` = opened
   * from that habit's Start on Today, so finishing checks it off.
   */
  WorkoutsApp: { habitId?: string; launch?: WorkoutsLaunch } | undefined;
  /** The Meditate mini-app (Lab) — same shape as WorkoutsApp. */
  MeditateApp: { habitId?: string } | undefined;
  /** Compose (Lab): guided sessions written and voiced on request. */
  ComposeApp: undefined;
  /** The Meals mini-app (Lab). `habitId` = opened from that habit on Today. */
  MealsApp: { habitId?: string } | undefined;
  /** Hot & Cold (Lab): cold plunges and sauna, time and temperature. */
  HotColdApp: undefined;
  /** Avoidance Training (Lab): the things you keep putting off, one rep a day. */
  AvoidanceApp: undefined;
  /** Apps (admin-only, 2026-11-20): browse every app and add one to Today. */
  AppStore: undefined;
  /** One app's page in Apps. */
  AppStoreDetail: { appId: CatalogAppId };
  /** Close out the day (2026-11-20): its home and three beats. */
  NightlyApp: undefined;
  /** Craving Crusher's home (2026-11-20). */
  CravingApp: undefined;
  /** Craving Crusher's ride itself (CravingCrusherScreen), opened from its home. */
  CravingRide: undefined;
  /** Your pod (docs/pods.md; Lab switch "pods" while it's being tried). */
  Pod: undefined;
  /** Start a pod or join one with a code. */
  PodSetup: { mode?: 'start' | 'join' } | undefined;
};

// ============================================================================
// AUTH STACK
// ============================================================================

export type AuthStackParamList = {
  Login: undefined;
  Signup: undefined;
};

// ============================================================================
// MAIN TABS
// ============================================================================

export type MainTabParamList = {
  Home: NavigatorScreenParams<HomeStackParamList>;
  Progress: NavigatorScreenParams<ProgressStackParamList>;
  Settings: NavigatorScreenParams<SettingsStackParamList>;
  // ---- Archived tabs -------------------------------------------------------
  // Kept in the param list so the screens and their navigation types still
  // compile and nothing has to be deleted, but no longer registered in
  // MainTabs. Re-add a <Tab.Screen> to bring one back.
  Challenges: NavigatorScreenParams<ChallengesStackParamList>;
  Tools: NavigatorScreenParams<WorksheetsStackParamList>;
};

// The Challenges tab reuses the challenge-flow screens (they also stay in the
// Home stack for goal/planner entry points). Param shapes are picked from
// HomeStackParamList so the shared screen components stay type-compatible.
export type ChallengesStackParamList = Pick<
  HomeStackParamList,
  | 'CreateChallenge'
  | 'PastChallenges'
  | 'ChallengeLibrary'
  | 'ActionChallenges'
  | 'CompleteChallenge'
  | 'EditChallenge'
  | 'ExtendedChallengeProgress'
  | 'ChallengeDetail'
  | 'ProgramDiscovery'
  | 'ProgramDetail'
  | 'ProgramDashboard'
  | 'ProgramCompletion'
  | 'ProgramFailed'
> & {
  TrainingHome: undefined;
  ChallengesHome: undefined;
  AvoidanceTraining: undefined;
};

// ============================================================================
// PRACTICE SESSION
// ============================================================================

/**
 * Params for the forward practice-session flow. Shared so the flow can be hosted
 * from any stack that launches it (Home) — `goBack` returns to where it started.
 */
export type PracticeSessionParams = {
  practiceId: string; // catalog id — drives the Ready brief, flow, tracking
  habitId: string; // adopted instance id to log the completion against
  habitName: string;
};

// ============================================================================
// HOME STACK
// ============================================================================

export type HomeStackParamList = {
  HomeScreen: undefined;
  // The redesign's page for one app, opened from a row on Today.
  AppPage: { appId: TodayAppId };
  // Forward practice-session flow, also hosted here so taps from the Home list
  // run the new flow and return to Home (not the Practices tab) when done.
  PracticeSession: PracticeSessionParams;
  // One-time post-first-practice Debrief (recovery science, pleasure trap,
  // research) — triggered from the session flow or the home fallback card
  Debrief: undefined;
  StartChallenge: { forDate?: string } | undefined;
  CreateChallenge: { forDate?: string } | undefined;
  PastChallenges: { forDate?: string } | undefined;
  ChallengeLibrary: { forDate?: string } | undefined;
  ActionChallenges: {
    actionType: ActionType;
    initialTimeCategory?: TimeCategory;
    initialLifeDomain?: string;
  };
  CompleteChallenge: { challenge: Challenge };
  EditChallenge: { challenge: Challenge };
  ExtendedChallengeProgress: { challenge: Challenge };
  ChallengeDetail: { challengeId: string };
  ManageHabits: undefined;
  // Curated practices open by catalog `practiceId`; user-authored (custom)
  // practices open by their instance `habitId`. (Was in the retired Practices tab.)
  // `readOnly` hides adopt/status CTAs — used when opened mid-session as "Learn more".
  PracticeDetail: { practiceId: string; readOnly?: boolean } | { habitId: string; readOnly?: boolean };
  HabitDetail: { habitId: string };
  /** Practices the user has put away — restorable, history intact. */
  ArchivedHabits: undefined;
  HabitActionPlan: {
    habitId: string;
    prefilled?: HabitActionPlan;
    afterSaveRoute?: string;
    supportsPairing?: boolean;
    reminder?: HabitReminder;
  };
  CreateHabit: undefined;
  HabitLibrary: undefined;
  TraditionalHabits: undefined;
  HabitLibraryDetail: { habitId: string };
  ProgramDiscovery: undefined;
  ProgramDetail: { programId: string };
  ProgramDashboard: { enrollmentId: string };
  ProgramCompletion: {
    enrollmentId: string;
    totalPoints: number;
    bonusPoints: number;
  };
  ProgramFailed: { enrollmentId: string };
  NightlyReflection: undefined;
  JourneyCheckin: undefined;
  CustomizeHome: undefined;
  MantraScreen: undefined;
  DeferredOnboarding: undefined;
  MicroExerciseFeeling: { trigger_context: MicroExerciseTrigger };
  MicroExerciseQuestion: {
    session: MicroExerciseSessionState;
    question_index: number;
    exercise: MicroExerciseDefinition;
  };
  MicroExerciseCommitment: {
    session: MicroExerciseSessionState;
    exercise: MicroExerciseDefinition;
  };
  MicroExerciseComplete: {
    session: MicroExerciseSessionState;
    exercise: MicroExerciseDefinition;
    pointsAwarded: number;
  };
  MicroExerciseFollowUp: { entry_id: string; user_id: string };
  CravingCrusher: undefined;
};

// ============================================================================
// PROGRESS STACK
// ============================================================================

export type ProgressStackParamList = {
  ProgressScreen: undefined;
  DayDetail: { date: string };
  ReflectionDetail: undefined;
  ReflectionEntry: { reflection: DailyReflection };
  ChallengeDetail: { challengeId: string };
  CompleteChallenge: { challenge: Challenge };
  ExtendedChallengeProgress: { challenge: Challenge };
  HabitDetail: { habitId: string };
  HabitActionPlan: HomeStackParamList['HabitActionPlan'];
  ProgramDashboard: { enrollmentId: string };
  CreateChallenge: { forDate?: string } | undefined;
  ManageHabits: undefined;
};

// ============================================================================
// WORKSHEETS / TOOLS STACK
// ============================================================================

export type WorksheetsStackParamList = {
  WorksheetLibraryScreen: undefined;
  WorksheetForm: {
    templateId: string;
    entryId?: string;
    resumeDraft?: boolean;
  };
  WorksheetHistory: undefined;
  WorksheetDetail: { entryId: string };
  // Your Story (Proof Points)
  YourStoryLanding: undefined;
  AddProofPoint: undefined;
  ProofPointLibrary: undefined;
};

// ============================================================================
// SETTINGS STACK
// ============================================================================

export type SettingsStackParamList = {
  SettingsScreen: undefined;
  EditProfile: undefined;
  /** Lab switch `voice` (screens/Settings/YourVoiceScreen). */
  YourVoice: undefined;
  /**
   * The admin area, nested here rather than occupying a fifth tab. Admin is a
   * maintenance destination, not a daily one, and a tab that exists for one
   * account crowds the bar for everyone who sees it.
   */
  Admin: NavigatorScreenParams<AdminStackParamList> | undefined;
};

// ============================================================================
// ADMIN STACK
// ============================================================================

export type AdminStackParamList = {
  AdminDashboard: undefined;
  AdminChallenges: undefined;
  AdminChallengeEdit: { mode: 'create' | 'edit'; challengeId?: string };
  AdminFunFacts: undefined;
  AdminFunFactEdit: { mode: 'create' | 'edit'; funFactId?: string };
  AdminTidbits: undefined;
  AdminTidbitEdit: { mode: 'create' | 'edit'; tidbitId?: string };
  AdminRules: undefined;
  AdminRuleEdit: { mode: 'create' | 'edit'; ruleId?: string };
  AdminTools: undefined;
  AdminToolEdit: { mode: 'create' | 'edit'; toolId?: string };
  AdminCategories: undefined;
  AdminMicroExercises: undefined;
  AdminMicroExerciseEdit: { mode: 'create' | 'edit'; feelingKey?: string };
  AdminPractices: undefined;
  AdminCopy: undefined;
  AdminMealsScoring: undefined;
  AdminPracticeEdit: { mode: 'create' | 'edit'; practiceId?: string };
  Lab: undefined;
  LabExperiment: { experimentId: string };
};

// ============================================================================
// HELPER TYPES — use these as screen Props types
// ============================================================================

// Home Stack
export type HomeScreenProps<T extends keyof HomeStackParamList> =
  NativeStackScreenProps<HomeStackParamList, T>;

// Challenges Stack
export type ChallengesScreenProps<T extends keyof ChallengesStackParamList> =
  NativeStackScreenProps<ChallengesStackParamList, T>;

// Progress Stack
export type ProgressScreenProps<T extends keyof ProgressStackParamList> =
  NativeStackScreenProps<ProgressStackParamList, T>;

// Worksheets Stack
export type WorksheetsScreenProps<T extends keyof WorksheetsStackParamList> =
  NativeStackScreenProps<WorksheetsStackParamList, T>;

// Settings Stack
export type SettingsScreenProps<T extends keyof SettingsStackParamList> =
  NativeStackScreenProps<SettingsStackParamList, T>;

// Admin Stack
export type AdminScreenProps<T extends keyof AdminStackParamList> =
  NativeStackScreenProps<AdminStackParamList, T>;

// Auth Stack
export type AuthScreenProps<T extends keyof AuthStackParamList> =
  NativeStackScreenProps<AuthStackParamList, T>;

// Navigation prop helpers (for useNavigation hook)
export type HomeNavigation = NativeStackNavigationProp<HomeStackParamList>;
export type ProgressNavigation = NativeStackNavigationProp<ProgressStackParamList>;
export type WorksheetsNavigation = NativeStackNavigationProp<WorksheetsStackParamList>;
export type SettingsNavigation = NativeStackNavigationProp<SettingsStackParamList>;
export type AdminNavigation = NativeStackNavigationProp<AdminStackParamList>;
