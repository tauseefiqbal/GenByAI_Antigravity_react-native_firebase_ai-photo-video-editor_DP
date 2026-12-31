import React from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/context/AuthContext';
import { useProjects } from '@/hooks/useProjects';
import { useFirebaseEmulators } from '@/config/firebase';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/theme';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

export default function ProfileScreen() {
  const { session, profile, signOut, isFirebaseConfigured } = useAuth();
  const { projects } = useProjects();

  const remaining = profile?.aiCreditsRemaining ?? 50;
  const limit = profile?.aiCreditsMonthlyLimit ?? 50;
  const ratio = Math.min(1, Math.max(0, remaining / Math.max(1, limit)));

  const photoCount = projects.filter((p) => p.mediaType === 'photo').length;
  const videoCount = projects.filter((p) => p.mediaType === 'video').length;

  function handleSignOut() {
    Alert.alert('Sign Out', 'Are you sure you want to sign out of Lumina AI Studio?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await signOut();
          router.replace('/(auth)/login');
        },
      },
    ]);
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.pageTitle}>Creator Profile</Text>

        <Card style={styles.userCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {(profile?.displayName || session?.displayName || 'C')
                .charAt(0)
                .toUpperCase()}
            </Text>
          </View>
          <View style={styles.userInfo}>
            <Text style={styles.name}>
              {profile?.displayName || session?.displayName || 'Studio Creator'}
            </Text>
            <Text style={styles.email}>{profile?.email || session?.email}</Text>
            <View style={styles.badgeRow}>
              <Badge
                label={(profile?.plan || 'free').toUpperCase() + ' PLAN'}
                color={COLORS.primaryLight}
              />
              {session?.isDemo ? (
                <Badge label="DEMO STUDIO" color={COLORS.accent} />
              ) : null}
            </View>
          </View>
        </Card>

        <Card style={styles.sectionCard}>
          <View style={styles.creditHeader}>
            <Text style={styles.sectionHeading}>Monthly AI Credits</Text>
            <Text style={styles.creditCount}>
              {remaining} / {limit}
            </Text>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${ratio * 100}%` }]} />
          </View>
          <Text style={styles.helperText}>
            Credits are deducted atomically via Firebase Cloud Functions transactions and automatically refunded if a job fails.
          </Text>
        </Card>

        <View style={styles.statsRow}>
          <Card style={styles.statBox}>
            <Ionicons name="image-outline" size={22} color={COLORS.primaryLight} />
            <Text style={styles.statNumber}>{photoCount}</Text>
            <Text style={styles.statLabel}>Photos</Text>
          </Card>
          <Card style={styles.statBox}>
            <Ionicons name="videocam-outline" size={22} color={COLORS.accent} />
            <Text style={styles.statNumber}>{videoCount}</Text>
            <Text style={styles.statLabel}>Videos</Text>
          </Card>
          <Card style={styles.statBox}>
            <Ionicons name="sparkles-outline" size={22} color={COLORS.success} />
            <Text style={styles.statNumber}>
              {projects.reduce((acc, p) => acc + p.aiHistory.length, 0)}
            </Text>
            <Text style={styles.statLabel}>AI Edits</Text>
          </Card>
        </View>

        <Card style={styles.sectionCard}>
          <Text style={styles.sectionHeading}>Backend Connection</Text>
          <InfoRow
            label="Firebase Mode"
            value={
              session?.isDemo
                ? 'Local Demo Engine'
                : useFirebaseEmulators
                ? 'Firebase Local Emulators'
                : isFirebaseConfigured
                ? 'Firebase Production'
                : 'Unconfigured'
            }
          />
          <InfoRow label="Storage Rules" value="User-scoped (25MB Photo / 250MB Video)" />
          <InfoRow label="Cloud Functions" value="v2 TypeScript (us-central1)" />
        </Card>

        <Button
          title="Sign Out"
          variant="danger"
          icon="log-out-outline"
          onPress={handleSignOut}
          style={styles.signOutBtn}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scroll: {
    padding: SPACING.xl,
    paddingBottom: SPACING.xxxl,
  },
  pageTitle: {
    ...TYPOGRAPHY.h1,
    color: COLORS.textPrimary,
    marginBottom: SPACING.xl,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.lg,
    marginBottom: SPACING.lg,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    ...TYPOGRAPHY.h1,
    color: '#FFFFFF',
  },
  userInfo: {
    flex: 1,
  },
  name: {
    ...TYPOGRAPHY.h2,
    color: COLORS.textPrimary,
  },
  email: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  sectionCard: {
    marginBottom: SPACING.lg,
  },
  creditHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  sectionHeading: {
    ...TYPOGRAPHY.h3,
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  creditCount: {
    ...TYPOGRAPHY.h3,
    color: COLORS.primaryLight,
  },
  progressTrack: {
    height: 10,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceElevated,
    overflow: 'hidden',
    marginBottom: SPACING.sm,
  },
  progressFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.pill,
  },
  helperText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    lineHeight: 18,
  },
  statsRow: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginBottom: SPACING.lg,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: SPACING.lg,
  },
  statNumber: {
    ...TYPOGRAPHY.h1,
    color: COLORS.textPrimary,
    marginTop: SPACING.xs,
  },
  statLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  infoLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  infoValue: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textPrimary,
    fontWeight: '600',
    textAlign: 'right',
    flexShrink: 1,
    marginLeft: SPACING.md,
  },
  signOutBtn: {
    marginTop: SPACING.sm,
  },
});
