import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/context/AuthContext';
import { useProjects } from '@/hooks/useProjects';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/theme';
import { AI_TOOLS_CATALOG } from '@/constants/aiTools';
import { ProjectCard } from '@/components/media/ProjectCard';
import {
  MediaPickerModal,
  PickedMediaPayload,
} from '@/components/media/MediaPickerModal';
import { EmptyState } from '@/components/ui/EmptyState';
import { Badge } from '@/components/ui/Badge';

export default function StudioHomeScreen() {
  const { session, profile } = useAuth();
  const { projects, createProject, removeProject } = useProjects();
  const [pickerVisible, setPickerVisible] = useState(false);

  const recentProjects = projects.slice(0, 4);

  async function handleImport(payload: PickedMediaPayload) {
    const project = await createProject(payload);
    router.push(`/editor/${project.id}`);
  }

  function confirmDelete(projectId: string, title: string) {
    Alert.alert('Delete Project', `Remove "${title}" from your studio?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => removeProject(projectId),
      },
    ]);
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Welcome back,</Text>
            <Text style={styles.userName}>
              {profile?.displayName || session?.displayName || 'Creator'}
            </Text>
          </View>
          <View style={styles.creditPill}>
            <Ionicons name="sparkles" size={14} color={COLORS.primaryLight} />
            <Text style={styles.creditText}>
              {profile?.aiCreditsRemaining ?? 50} credits
            </Text>
          </View>
        </View>

        <LinearGradient
          colors={['#5B3CE0', '#2563EB', '#0EA5E9']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroCard}
        >
          <Badge label="AI STUDIO ENGINE" color="#FFFFFF" style={styles.heroBadge} />
          <Text style={styles.heroTitle}>Create stunning photos & videos with AI</Text>
          <Text style={styles.heroSubtitle}>
            One-tap Auto Enhance, Cinema LUT grading, 4K Super Resolution, Smart Video Trim & Auto Captions.
          </Text>

          <View style={styles.heroActions}>
            <Pressable
              onPress={() => setPickerVisible(true)}
              style={({ pressed }) => [styles.heroPrimaryBtn, pressed && { opacity: 0.9 }]}
            >
              <Ionicons name="add-circle" size={20} color={COLORS.primaryDark} />
              <Text style={styles.heroPrimaryText}>New Project</Text>
            </Pressable>
            <Pressable
              onPress={() => router.push('/(tabs)/ai-tools')}
              style={({ pressed }) => [styles.heroGhostBtn, pressed && { opacity: 0.8 }]}
            >
              <Text style={styles.heroGhostText}>Explore AI Tools</Text>
            </Pressable>
          </View>
        </LinearGradient>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Quick AI Tools</Text>
          <Pressable onPress={() => router.push('/(tabs)/ai-tools')}>
            <Text style={styles.seeAll}>See all</Text>
          </Pressable>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.toolsStrip}
        >
          {AI_TOOLS_CATALOG.slice(0, 5).map((tool) => (
            <Pressable
              key={tool.id}
              onPress={() => {
                if (projects.length > 0) {
                  router.push(`/editor/${projects[0].id}`);
                } else {
                  setPickerVisible(true);
                }
              }}
              style={({ pressed }) => [styles.toolChip, pressed && { opacity: 0.85 }]}
            >
              <View style={[styles.toolIconBox, { backgroundColor: `${tool.accentColor}22` }]}>
                <Ionicons
                  name={tool.icon as keyof typeof Ionicons.glyphMap}
                  size={20}
                  color={tool.accentColor}
                />
              </View>
              <Text style={styles.toolTitle}>{tool.shortTitle}</Text>
              <Text style={styles.toolCost}>{tool.creditCost} cr</Text>
            </Pressable>
          ))}
        </ScrollView>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Projects</Text>
          <Pressable onPress={() => router.push('/(tabs)/projects')}>
            <Text style={styles.seeAll}>View all ({projects.length})</Text>
          </Pressable>
        </View>

        {recentProjects.length === 0 ? (
          <EmptyState
            icon="images-outline"
            title="Start your first edit"
            description="Import a photo or video from your camera roll, or load a studio sample to try AI editing."
            actionLabel="Import Media"
            onAction={() => setPickerVisible(true)}
          />
        ) : (
          recentProjects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onPress={() => router.push(`/editor/${project.id}`)}
              onDelete={() => confirmDelete(project.id, project.title)}
            />
          ))
        )}
      </ScrollView>

      <MediaPickerModal
        visible={pickerVisible}
        onClose={() => setPickerVisible(false)}
        onPicked={handleImport}
      />
    </SafeAreaView>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  greeting: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  userName: {
    ...TYPOGRAPHY.h1,
    color: COLORS.textPrimary,
  },
  creditPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.pill,
  },
  creditText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textPrimary,
    fontWeight: '700',
  },
  heroCard: {
    borderRadius: RADIUS.xl,
    padding: SPACING.xl,
    marginBottom: SPACING.xxl,
  },
  heroBadge: {
    marginBottom: SPACING.md,
  },
  heroTitle: {
    ...TYPOGRAPHY.h1,
    color: '#FFFFFF',
    marginBottom: SPACING.sm,
  },
  heroSubtitle: {
    ...TYPOGRAPHY.body,
    color: 'rgba(255,255,255,0.88)',
    marginBottom: SPACING.xl,
  },
  heroActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  heroPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs + 2,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.md,
  },
  heroPrimaryText: {
    ...TYPOGRAPHY.h3,
    fontSize: 14,
    color: COLORS.primaryDark,
  },
  heroGhostBtn: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.md,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  heroGhostText: {
    ...TYPOGRAPHY.h3,
    fontSize: 14,
    color: '#FFFFFF',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    ...TYPOGRAPHY.h2,
    color: COLORS.textPrimary,
  },
  seeAll: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primaryLight,
  },
  toolsStrip: {
    gap: SPACING.md,
    paddingBottom: SPACING.xl,
  },
  toolChip: {
    width: 102,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    alignItems: 'center',
  },
  toolIconBox: {
    width: 42,
    height: 42,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  toolTitle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textPrimary,
    fontWeight: '600',
  },
  toolCost: {
    ...TYPOGRAPHY.micro,
    color: COLORS.textMuted,
    marginTop: 2,
  },
});
