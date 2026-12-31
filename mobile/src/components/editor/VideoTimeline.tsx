import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Slider from '@react-native-community/slider';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/theme';
import { VideoEditState } from '@/types/domain';
import { formatDuration } from '@/utils/formatters';

const SPEEDS: VideoEditState['playbackSpeed'][] = [0.5, 0.75, 1, 1.25, 1.5, 2];

export interface VideoTimelineProps {
  durationSec: number;
  video: VideoEditState;
  onChange: (partial: Partial<VideoEditState>) => void;
}

export function VideoTimeline({
  durationSec,
  video,
  onChange,
}: VideoTimelineProps) {
  const safeDuration = Math.max(2, durationSec);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.rowHeader}>
        <Text style={styles.sectionTitle}>
          Trim Range ({formatDuration(video.trimStartSec)} –{' '}
          {formatDuration(video.trimEndSec)})
        </Text>
        <Pressable
          onPress={() => onChange({ muted: !video.muted })}
          style={[styles.muteBtn, video.muted && styles.muteBtnActive]}
        >
          <Ionicons
            name={video.muted ? 'volume-mute' : 'volume-high'}
            size={16}
            color={video.muted ? COLORS.danger : COLORS.textPrimary}
          />
          <Text style={styles.muteText}>{video.muted ? 'Muted' : 'Audio On'}</Text>
        </Pressable>
      </View>

      <View style={styles.sliderBlock}>
        <Text style={styles.sliderLabel}>
          Start: {formatDuration(video.trimStartSec)}
        </Text>
        <Slider
          minimumValue={0}
          maximumValue={Math.max(0.5, video.trimEndSec - 1)}
          step={0.5}
          value={video.trimStartSec}
          onSlidingComplete={(val) =>
            onChange({ trimStartSec: Number(val.toFixed(1)) })
          }
          minimumTrackTintColor={COLORS.accent}
          maximumTrackTintColor={COLORS.border}
          thumbTintColor={COLORS.accent}
        />

        <Text style={styles.sliderLabel}>
          End: {formatDuration(video.trimEndSec)}
        </Text>
        <Slider
          minimumValue={Math.min(safeDuration - 0.5, video.trimStartSec + 1)}
          maximumValue={safeDuration}
          step={0.5}
          value={video.trimEndSec}
          onSlidingComplete={(val) =>
            onChange({ trimEndSec: Number(val.toFixed(1)) })
          }
          minimumTrackTintColor={COLORS.primaryLight}
          maximumTrackTintColor={COLORS.border}
          thumbTintColor={COLORS.primaryLight}
        />
      </View>

      <Text style={styles.sectionTitle}>Playback Speed</Text>
      <View style={styles.speedRow}>
        {SPEEDS.map((spd) => {
          const active = video.playbackSpeed === spd;
          return (
            <Pressable
              key={spd}
              onPress={() => onChange({ playbackSpeed: spd })}
              style={[styles.speedPill, active && styles.speedPillActive]}
            >
              <Text style={[styles.speedText, active && styles.speedTextActive]}>
                {spd}x
              </Text>
            </Pressable>
          );
        })}
      </View>

      {video.captions.length > 0 ? (
        <View style={styles.captionsBox}>
          <View style={styles.rowHeader}>
            <Text style={styles.sectionTitle}>
              AI Captions ({video.captions.length})
            </Text>
            <Pressable onPress={() => onChange({ captions: [] })}>
              <Text style={styles.clearLink}>Clear</Text>
            </Pressable>
          </View>
          {video.captions.map((c) => (
            <Text key={c.id} style={styles.captionItem}>
              [{formatDuration(c.startSec)}–{formatDuration(c.endSec)}] {c.text}
            </Text>
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: SPACING.lg,
    gap: SPACING.sm,
    paddingBottom: SPACING.md,
  },
  rowHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textPrimary,
    fontWeight: '700',
  },
  muteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: SPACING.md,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  muteBtnActive: {
    borderColor: COLORS.danger,
  },
  muteText: {
    ...TYPOGRAPHY.micro,
    color: COLORS.textPrimary,
  },
  sliderBlock: {
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: RADIUS.md,
    padding: SPACING.sm + 2,
  },
  sliderLabel: {
    ...TYPOGRAPHY.micro,
    color: COLORS.textSecondary,
  },
  speedRow: {
    flexDirection: 'row',
    gap: SPACING.xs + 2,
  },
  speedPill: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  speedPillActive: {
    borderColor: COLORS.accent,
    backgroundColor: `${COLORS.accent}22`,
  },
  speedText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  speedTextActive: {
    color: COLORS.accent,
    fontWeight: '700',
  },
  captionsBox: {
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    gap: 4,
  },
  clearLink: {
    ...TYPOGRAPHY.caption,
    color: COLORS.danger,
  },
  captionItem: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
});
