import React, { useState, useEffect, useLayoutEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Linking, Switch } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { RootStackParamList, SettingsNavigation } from '../../types/navigation';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Fonts, FontSizes, Spacing } from '../../constants/theme';
import { Card } from '../../components/common/Card';
import { Copy } from '../../components/common/Copy';
import { useCopy } from '../../context/CopyContext';
import { Button } from '../../components/common/Button';
import { useAuth } from '../../context/AuthContext';
import { useVoice } from '../../hooks/useVoice';
import { logOut } from '../../services/auth';
import { resetOnboarding, getUser, clearUserAccount, deleteAccountPermanently, clearPushToken } from '../../services/users';
import { registerForPushNotifications } from '../../services/notifications';
import { cancelAllHabitReminders } from '../../services/habitReminders';
import { showAlert, showConfirm } from '../../utils/alert';
import { PRIVACY_POLICY_URL } from '../../constants/links';
import { useBottomTabBarHeight } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { isRedesignOn } from '../../utils/redesign';
import { LargeTitle } from '../../components/common/LargeTitle';
import { ListGroup, ListRow } from '../../components/common/ListGroup';
import { TopScrim } from '../../components/common/TopScrim';
import { AppGoalsSheet } from '../../components/appSetup/AppGoalsSheet';
import { CloseOutReminderSheet } from '../../components/appSetup/CloseOutReminderSheet';
import { formatReminderTime } from '../../services/closeOutTimes';

export const SettingsScreen: React.FC = () => {
  const { user, userProfile, refreshProfile } = useAuth();
  // Null unless the Lab switch is on.
  const voice = useVoice();
  const navigation = useNavigation<SettingsNavigation>();
  const t = useCopy();
  const rootNav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const [username, setUsername] = useState<string | null>(null);
  const [clearing, setClearing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const [goalsOpen, setGoalsOpen] = useState(false);
  const [reminderOpen, setReminderOpen] = useState(false);
  const reminderTime = userProfile?.closeout_reminder_time;
  const reminderLabel = reminderTime
    ? t('settings.reminder.every', 'Every day at {time}', { time: formatReminderTime(reminderTime) })
    : t('settings.reminder.statusOff', 'Off');

  // Both sheets, rendered by either layout.
  const sheets = (
    <>
      <AppGoalsSheet visible={goalsOpen} mode="edit" onClose={() => setGoalsOpen(false)} />
      <CloseOutReminderSheet visible={reminderOpen} onClose={() => setReminderOpen(false)} />
    </>
  );

  // A stored token IS the opt-in record — the same signal the server filters on,
  // so the switch shows exactly what the backend believes.
  const pushEnabled = !!userProfile?.expoPushToken;

  // The redesign (everyone's look, applied at launch) draws its own title; see the
  // grouped-list return below the handlers.
  const redesign = isRedesignOn();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useBottomTabBarHeight();
  useLayoutEffect(() => {
    if (redesign) navigation.setOptions({ headerShown: false });
  }, [navigation, redesign]);

  useEffect(() => {
    const loadUserData = async () => {
      if (!user) return;
      try {
        const userData = await getUser(user.uid);
        setUsername(userData?.username || null);
      } catch (error) {
        console.error('Error loading user data:', error);
      }
    };
    loadUserData();
  }, [user]);

  const handleReplayOnboarding = async () => {
    if (!user) return;
    try {
      await resetOnboarding(user.uid);
      await refreshProfile();
    } catch (error) {
      console.error('Error resetting onboarding:', error);
      showAlert(
        t('settings.replay.errorTitle', 'Couldn’t replay the intro'),
        t('settings.replay.errorBody', 'Please try again in a moment.')
      );
    }
  };

  /**
   * The on/off switch for SERVER pushes.
   *
   * Turning it off clears the stored token, which is what removes the user from
   * the server's recipient query — it does not touch per-habit reminders, which
   * are local and were configured habit by habit. Before this existed the only
   * way out was revoking notifications at the OS level, which took the habit
   * reminders down with it.
   */
  const handleTogglePush = async (next: boolean) => {
    if (!user) return;
    setPushBusy(true);
    try {
      if (!next) {
        await clearPushToken(user.uid);
        await refreshProfile();
        return;
      }
      const token = await registerForPushNotifications(user.uid);
      if (!token) {
        // No token means the OS refused, or this is a simulator (which cannot
        // issue one at all). Either way the switch must stay off — showing it on
        // would promise notifications that can never arrive.
        showAlert(
          t('settings.push.blockedTitle', 'Notifications are blocked'),
          t(
            'settings.push.blockedBody',
            'Your phone is blocking notifications for Neuro-Nudge. You can turn them on in your device Settings, under Notifications.'
          )
        );
        return;
      }
      await refreshProfile();
    } catch (error) {
      console.error('Error toggling notifications:', error);
      showAlert(
        t('settings.push.errorTitle', 'Something went wrong'),
        t('settings.push.errorBody', 'Could not change your notification setting. Please try again.')
      );
    } finally {
      setPushBusy(false);
    }
  };

  const handleClearAccount = () => {
    showConfirm(
      t('settings.clear.title', 'Clear Account'),
      t(
        'settings.clear.message',
        'This deletes everything in your account — sessions, ratings, streaks, XP, reflections and settings — and starts you again from the intro. Your login stays the same. This cannot be undone.'
      ),
      async () => {
        if (!user) return;
        setClearing(true);
        try {
          const result = await clearUserAccount(user.uid);
          // The evening reminder's time went with the profile; take it off the phone too.
          await cancelAllHabitReminders();
          await refreshProfile();
          showAlert(
            t('settings.clear.doneTitle', 'Account cleared'),
            t('settings.clear.doneBody', 'Deleted {n} documents. You’re back at the start.', {
              n: result.deletedDocs,
            })
          );
        } catch (error) {
          console.error('Error clearing account:', error);
          showAlert(
            t('settings.clear.errorTitle', 'Couldn’t clear the account'),
            t('settings.clear.errorBody', 'Please try again.')
          );
        } finally {
          setClearing(false);
        }
      },
      t('settings.clear.button', 'Clear Everything')
    );
  };

  // Two confirmations, because unlike Clear Account this is irreversible and
  // takes the login with it.
  const handleDeleteAccount = () => {
    showConfirm(
      t('settings.delete.title', 'Delete Account'),
      t(
        'settings.delete.message',
        'This permanently deletes your account and everything in it — sessions, ratings, streaks, XP, reflections and settings. You will not be able to sign back in, and none of it can be recovered.'
      ),
      () => {
        showConfirm(
          t('settings.delete.confirmTitle', 'Are you sure?'),
          t('settings.delete.confirmBody', 'This cannot be undone.'),
          async () => {
            setDeleting(true);
            try {
              await deleteAccountPermanently();
              // Only once the delete has gone through: a failed delete leaves
              // the account, so it keeps its reminders. Clearing them is a
              // device call (cancel everything scheduled), so it needs no session.
              await cancelAllHabitReminders();
              // Sign-out inside the service drops us back to the auth screen,
              // so there is no post-delete UI to return to.
            } catch (error) {
              console.error('Error deleting account:', error);
              showAlert(
                t('settings.delete.errorTitle', 'Couldn’t delete your account'),
                t('settings.delete.errorBody', 'Please try again in a moment.')
              );
              setDeleting(false);
            }
          },
          t('settings.delete.forever', 'Delete Forever')
        );
      },
      t('settings.delete.continue', 'Continue')
    );
  };

  const handleLogout = () => {
    showConfirm(
      t('settings.signOut.title', 'Sign Out'),
      t('settings.signOut.message', 'Are you sure?'),
      async () => {
        // Local notifications are scheduled against the device, not the account,
        // so they outlive the session. Cancel before dropping it.
        await cancelAllHabitReminders();
        // The push token is the device's, not the account's. Forget it, or this
        // account's notifications keep arriving on a phone it has left.
        if (user) await clearPushToken(user.uid).catch(() => {});
        await logOut();
      },
      t('settings.signOut.button', 'Sign Out')
    );
  };

  if (redesign) {
    // Same actions as below, as iOS-style grouped rows (canvas "Settings").
    return (
      <View style={styles.redesignRoot}>
        <ScrollView
          style={styles.screen}
          contentContainerStyle={[
            styles.redesignContent,
            { paddingTop: insets.top + Spacing.sm, paddingBottom: tabBarHeight + Spacing.lg },
          ]}
        >
          <LargeTitle title={t('settings.screen.title', 'Settings')} />

          <ListGroup>
            <ListRow
              title={username ? `@${username}` : t('settings.row.profile', 'Profile')}
              subtitle={user?.email || t('settings.row.notSignedIn', 'Not signed in')}
              icon={{ name: 'person', color: Colors.gray }}
              onPress={() => navigation.navigate('EditProfile')}
            />
          </ListGroup>

          <ListGroup>
            <ListRow
              title={t('settings.row.browseApps', 'Browse apps')}
              subtitle={t('settings.row.browseAppsSub', 'Every app, what it does, add to Today')}
              icon={{ name: 'apps', color: Colors.primary }}
              onPress={() => rootNav.navigate('AppStore')}
            />
            <ListRow
              title={t('settings.row.appsGoals', 'Apps and weekly goals')}
              icon={{ name: 'flag', color: Colors.primary }}
              onPress={() => setGoalsOpen(true)}
            />
            <ListRow
              title={t('settings.row.eveningReminder', 'Evening reminder')}
              subtitle={reminderLabel}
              icon={{ name: 'moon', color: Colors.gray }}
              onPress={() => setReminderOpen(true)}
            />
            {voice ? (
              <ListRow
                title={t('settings.row.voice', 'Your voice')}
                subtitle={voice.name}
                icon={{ name: 'chatbubble-ellipses', color: Colors.primary }}
                onPress={() => navigation.navigate('YourVoice')}
              />
            ) : null}
          </ListGroup>

          <ListGroup footer={t(
              'settings.notifications.desc',
              "Occasional nudges when you've been away, and a recap when you've put a week together. At most three a week, never more than one a day."
            )}>
            <ListRow
              title={t('settings.row.notifications', 'Notifications')}
              right={
                <Switch
                  value={pushEnabled}
                  onValueChange={handleTogglePush}
                  disabled={pushBusy}
                  trackColor={{ true: Colors.primary }}
                />
              }
            />
          </ListGroup>

          <ListGroup>
            <ListRow title={t('settings.row.replayIntro', 'Replay intro')} onPress={handleReplayOnboarding} />
            <ListRow title={t('settings.row.feedback', 'Send feedback')} onPress={() => Linking.openURL('https://forms.gle/TNQCzas3JyHs3fNU9')} />
            <ListRow title={t('settings.row.privacy', 'Privacy policy')} onPress={() => Linking.openURL(PRIVACY_POLICY_URL)} />
          </ListGroup>

          {/* Admin only, as below: a maintenance destination, and Clear Account is a build tool. */}
          {userProfile?.is_admin === true && (
            <ListGroup title={t('settings.row.adminGroup', 'Admin')}>
              <ListRow
                title={t('settings.row.admin', 'Admin')}
                subtitle={t('settings.row.adminSub', 'Catalog, tidbits, rules and seeding')}
                onPress={() => navigation.navigate('Admin')}
              />
              <ListRow
                title={clearing ? t('settings.row.clearing', 'Clearing…') : t('settings.row.clear', 'Clear account')}
                tint="destructive"
                chevron={false}
                onPress={clearing ? undefined : handleClearAccount}
              />
            </ListGroup>
          )}

          <ListGroup footer={t(
            'settings.row.deleteFooter',
            'Delete account permanently erases your account and all of your data. This cannot be undone.'
          )}>
            <ListRow title={t('settings.row.signOut', 'Sign out')} tint="accent" chevron={false} onPress={handleLogout} />
            <ListRow
              title={
                deleting ? t('settings.row.deleting', 'Deleting account…') : t('settings.row.delete', 'Delete account')
              }
              tint="destructive"
              chevron={false}
              onPress={deleting ? undefined : handleDeleteAccount}
            />
          </ListGroup>
        </ScrollView>
        <TopScrim />
        {sheets}
      </View>
    );
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.scrollContent}>
      {/* Profile */}
      <Card style={styles.card} onPress={() => navigation.navigate('EditProfile')}>
        <View style={styles.navRow}>
          <View style={styles.profileInfo}>
            <Copy id="settings.classic.profile" style={styles.label}>
              Profile
            </Copy>
            {username && <Text style={styles.username}>@{username}</Text>}
            <Text style={styles.email}>{user?.email || t('settings.row.notSignedIn', 'Not signed in')}</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={Colors.gray} />
        </View>
      </Card>

      {/* Apps and weekly goals (services/appSetup.ts) */}
      <Card style={styles.card} onPress={() => setGoalsOpen(true)}>
        <View style={styles.navRow}>
          <View style={styles.profileInfo}>
            <Copy id="settings.classic.appsGoals" style={styles.label}>
              Apps and Weekly Goals
            </Copy>
            <Copy id="settings.classic.appsGoalsDesc" style={styles.desc}>
              Which apps are on Today, and how often each one asks for
            </Copy>
          </View>
          <Ionicons name="chevron-forward" size={20} color={Colors.gray} />
        </View>
      </Card>

      {/* The close-out reminder (services/closeOutReminder.ts) */}
      <Card style={styles.card} onPress={() => setReminderOpen(true)}>
        <View style={styles.navRow}>
          <View style={styles.profileInfo}>
            <Copy id="settings.classic.eveningReminder" style={styles.label}>
              Evening Reminder
            </Copy>
            <Text style={styles.desc}>{reminderLabel}</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={Colors.gray} />
        </View>
      </Card>

      {/* NOTE: "How It Works" was removed 2026-09-18. It described the app as
          three pillars — Challenges, Practices, Programs — none of which are
          current: two are off the tab bar and the third is now just habits.
          Explanation lives on the screens themselves, in the "i" info icons
          (FeatureInfoModal / ScreenIntro), which is where it gets read. */}

      {/* Admin — only for flagged accounts. Lives here rather than as a fifth
          tab: it is a maintenance destination, not a daily one, and a tab that
          exists for one account crowds the bar for everyone who sees it. */}
      {userProfile?.is_admin === true && (
        <Card style={styles.card} onPress={() => navigation.navigate('Admin')}>
          <View style={styles.navRow}>
            <View>
              <Copy id="settings.classic.admin" style={styles.label}>
                Admin
              </Copy>
              <Copy id="settings.classic.adminDesc" style={styles.desc}>
                Catalog, tidbits, rules and seeding
              </Copy>
            </View>
            <Ionicons name="chevron-forward" size={20} color={Colors.gray} />
          </View>
        </Card>
      )}

      {/* Send Feedback */}
      <Card style={styles.card} onPress={() => Linking.openURL('https://forms.gle/TNQCzas3JyHs3fNU9')}>
        <View style={styles.navRow}>
          <View>
            <Copy id="settings.classic.feedback" style={styles.label}>
              Send Feedback
            </Copy>
            <Copy id="settings.classic.feedbackDesc" style={styles.desc}>
              Share your thoughts and suggestions
            </Copy>
          </View>
          <Ionicons name="open-outline" size={20} color={Colors.gray} />
        </View>
      </Card>

      {/* Privacy Policy */}
      <Card style={styles.card} onPress={() => Linking.openURL(PRIVACY_POLICY_URL)}>
        <View style={styles.navRow}>
          <View>
            <Copy id="settings.classic.privacy" style={styles.label}>
              Privacy Policy
            </Copy>
            <Copy id="settings.classic.privacyDesc" style={styles.desc}>
              What we collect and how to delete it
            </Copy>
          </View>
          <Ionicons name="open-outline" size={20} color={Colors.gray} />
        </View>
      </Card>

      {/* Tutorial */}
      <Card style={styles.card}>
        <Copy id="settings.classic.tutorial" style={styles.label}>
          Tutorial
        </Copy>
        <Copy id="settings.classic.tutorialDesc" style={styles.desc}>
          Revisit the intro of the app.
        </Copy>
        <View style={styles.buttonRow}>
          <Button
            title={t('settings.classic.replay', 'Replay Intro')}
            onPress={handleReplayOnboarding}
            variant="outline"
            style={styles.halfButton}
          />
        </View>
      </Card>

      {/* Notifications */}
      <Card style={styles.card}>
        <View style={styles.toggleRow}>
          <View style={styles.toggleText}>
            <Copy id="settings.classic.notifications" style={styles.label}>
              Notifications
            </Copy>
            <Copy id="settings.notifications.desc.classic" style={styles.desc}>
              {"Occasional nudges when you've been away, and a recap when you've put a week together. At most three a week, never more than one a day."}
            </Copy>
          </View>
          <Switch
            value={pushEnabled}
            onValueChange={handleTogglePush}
            disabled={pushBusy}
            trackColor={{ true: Colors.primary }}
          />
        </View>
      </Card>

      {/* Clear Account (dev tool) — admin only, same gate as the Admin card above.
          This was shipping to every user until 2026-09-18: any account could
          wipe its own data with it. It's a build tool, not a feature. */}
      {userProfile?.is_admin === true && (
        <Button
          title={clearing ? t('settings.classic.clearing', 'Clearing...') : t('settings.classic.clear', 'Clear Account')}
          onPress={handleClearAccount}
          variant="outline"
          disabled={clearing}
          loading={clearing}
          style={{ marginTop: Spacing.lg }}
        />
      )}

      {/* Sign Out */}
      <Button
        title={t('settings.classic.signOut', 'Sign Out')}
        onPress={handleLogout}
        variant="outline"
        style={styles.logout}
      />

      {/* Delete Account — required by the Google Play and App Store account
          deletion policies, and mirrored by the web form at
          https://version-2-4afa1.web.app/delete-account */}
      <Card style={styles.deleteCard} onPress={deleting ? undefined : handleDeleteAccount}>
        <View style={styles.navRow}>
          <View style={styles.profileInfo}>
            <Text style={[styles.label, styles.dangerLabel]}>
              {deleting
                ? t('settings.classic.deleting', 'Deleting Account...')
                : t('settings.classic.delete', 'Delete Account')}
            </Text>
            <Copy id="settings.classic.deleteDesc" style={styles.desc}>
              Permanently erase your account and all of your data. This cannot be undone.
            </Copy>
          </View>
          <Ionicons name="trash-outline" size={20} color={Colors.danger} />
        </View>
      </Card>

      {sheets}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  redesignRoot: { flex: 1 },
  redesignContent: { paddingHorizontal: Spacing.md, gap: 24 },
  screen: {
    flex: 1,
    backgroundColor: Colors.lightGray,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  heading: {
    fontFamily: Fonts.primaryBold,
    fontSize: FontSizes.xxl,
    color: Colors.dark,
    marginBottom: Spacing.lg,
    marginTop: Spacing.md,
  },
  card: { marginBottom: Spacing.md },
  label: {
    fontFamily: Fonts.primaryBold,
    fontSize: FontSizes.md,
    color: Colors.dark,
    marginBottom: Spacing.xs,
  },
  email: {
    fontFamily: Fonts.secondary,
    fontSize: FontSizes.sm,
    color: Colors.gray,
  },
  username: {
    fontFamily: Fonts.secondaryBold,
    fontSize: FontSizes.md,
    color: Colors.primary,
    marginBottom: Spacing.xs,
  },
  profileInfo: {
    flex: 1,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  toggleText: {
    flex: 1,
  },
  desc: {
    fontFamily: Fonts.secondary,
    fontSize: FontSizes.sm,
    color: Colors.gray,
    lineHeight: 20,
  },
  navRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  halfButton: {
    flex: 1,
  },
  logout: { marginTop: Spacing.lg },
  deleteCard: {
    marginTop: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.danger,
  },
  dangerLabel: { color: Colors.danger },
});
