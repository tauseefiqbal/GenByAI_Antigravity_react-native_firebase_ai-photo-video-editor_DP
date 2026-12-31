import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/theme';
import { MediaProject } from '@/types/domain';
import { formatDuration, formatRelativeTime } from '@/utils/formatters';
import { Badge } from '@/components/ui/Badge';

export interface ProjectCardProps {
  project: MediaProject;
  onPress: () => void;
  onDelete?: () => void;
}

export function ProjectCard({ project, onPress, onDelete }: ProjectCardProps) {
  const isVideo = project.mediaType === 'video';
  const previewUri = project.thumbnailUrl || (isVideo ? undefined : project.originalUrl);

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.thumbContainer}>
        {previewUri ? (
          <Image source={{ uri: previewUri }} style={styles.thumb} resizeMode="cover" />
        ) : (
          <View style={styles.videoPlaceholder}>
            <Ionicons name="videocam" size={32} color={COLORS.accent} />
          </View>
        )}

        <View style={styles.topRow}>
          <Badge
            label={isVideo ? 'VIDEO' : 'PHOTO'}
            color={isVideo ? COLORS.accent : COLORS.primaryLight}
          />
          {isVideo && project.metadata.durationSec ? (
            <View style={styles.durationPill}>
              <Text style={styles.durationText}>
                {formatDuration(project.metadata.durationSec)}
              </Text>
            </View>
          ) : null}
        </View>

        {project.aiHistory.length > 0 ? (
          <View style={styles.aiPill}>
            <Ionicons name="sparkles" size={11} color="#FFFFFF" />
            <Text style={styles.aiPillText}>{project.aiHistory.length} AI</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.footer}>
        <View style={styles.meta}>
          <Text style={styles.title} numberOfLines={1}>
            {project.title}
          </Text>
          <Text style={styles.subtitle}>
            {formatRelativeTime(project.updatedAt)} · {project.status.toUpperCase()}
          </Text>
        </View>
        {onDelete ? (
          <Pressable
            hitSlop={10}
            onPress={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            accessibilityLabel={`Delete ${project.title}`}
            style={styles.deleteBtn}
          >
            <Ionicons name="trash-outline" size={18} color={COLORS.textMuted} />
          </Pressable>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    marginBottom: SPACING.md,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },
  thumbContainer: {
    height: 168,
    backgroundColor: COLORS.surfaceElevated,
    position: 'relative',
  },
  thumb: {
    width: '100%',
    height: '100%',
  },
  videoPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topRow: {
    position: 'absolute',
    top: SPACING.sm,
    left: SPACING.sm,
    right: SPACING.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  durationPill: {
    backgroundColor: COLORS.overlayDark,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
    borderRadius: RADIUS.sm,
  },
  durationText: {
    ...TYPOGRAPHY.micro,
    color: '#FFFFFF',
  },
  aiPill: {
    position: 'absolute',
    bottom: SPACING.sm,
    right: SPACING.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  aiPillText: {
    ...TYPOGRAPHY.micro,
    color: '#FFFFFF',
  },
  footer: {
    padding: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  meta: {
    flex: 1,
    marginRight: SPACING.sm,
  },
  title: {
    ...TYPOGRAPHY.h3,
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  subtitle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
  },
  deleteBtn: {
    padding: SPACING.xs,
  },
});
