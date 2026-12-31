import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { AVPlaybackStatus, ResizeMode, Video } from 'expo-av';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/theme';
import { getFilterPreset } from '@/constants/filters';
import { EditRecipe, MediaProject } from '@/types/domain';
import { formatDuration } from '@/utils/formatters';

export interface EditorCanvasProps {
  project: MediaProject;
  recipe: EditRecipe;
  isAIProcessing: boolean;
  aiProgress: number;
  aiStatusText?: string;
}

export function EditorCanvas({
  project,
  recipe,
  isAIProcessing,
  aiProgress,
  aiStatusText,
}: EditorCanvasProps) {
  const videoRef = useRef<Video | null>(null);
  const [showOriginal, setShowOriginal] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [positionSec, setPositionSec] = useState(0);

  const isVideo = project.mediaType === 'video';
  const preset = getFilterPreset(recipe.filterId);

  // Sync video playback speed & mute settings
  useEffect(() => {
    if (!isVideo || !videoRef.current || !recipe.video) return;
    videoRef.current.setRateAsync(recipe.video.playbackSpeed, true).catch(() => {});
    videoRef.current.setIsMutedAsync(recipe.video.muted).catch(() => {});
  }, [isVideo, recipe.video?.playbackSpeed, recipe.video?.muted]);

  const activeCaption = useMemo(() => {
    if (!isVideo || !recipe.video?.captions?.length) return null;
    return (
      recipe.video.captions.find(
        (cap) => positionSec >= cap.startSec && positionSec <= cap.endSec
      ) ?? null
    );
  }, [isVideo, recipe.video?.captions, positionSec]);

  const transformStyle = useMemo(() => {
    if (showOriginal) return [];
    const transforms: Array<
      { rotate: string } | { scaleX: number } | { scaleY: number }
    > = [];
    if (recipe.transform.rotation !== 0) {
      transforms.push({ rotate: `${recipe.transform.rotation}deg` });
    }
    if (recipe.transform.flipHorizontal) {
      transforms.push({ scaleX: -1 });
    }
    if (recipe.transform.flipVertical) {
      transforms.push({ scaleY: -1 });
    }
    return transforms;
  }, [recipe.transform, showOriginal]);

  // Visual overlay approximations for live real-time feedback on RN
  const brightnessOverlay = useMemo(() => {
    if (showOriginal) return null;
    const totalLight = recipe.adjustments.brightness + recipe.adjustments.exposure * 0.7;
    if (Math.abs(totalLight) < 3) return null;
    const alpha = Math.min(0.45, Math.abs(totalLight) / 220);
    return totalLight > 0
      ? `rgba(255, 255, 255, ${alpha.toFixed(2)})`
      : `rgba(0, 0, 0, ${alpha.toFixed(2)})`;
  }, [recipe.adjustments.brightness, recipe.adjustments.exposure, showOriginal]);

  const warmthOverlay = useMemo(() => {
    if (showOriginal) return null;
    const w = recipe.adjustments.warmth;
    if (Math.abs(w) < 4) return null;
    const alpha = Math.min(0.28, Math.abs(w) / 340);
    return w > 0
      ? `rgba(255, 162, 60, ${alpha.toFixed(2)})`
      : `rgba(56, 189, 248, ${alpha.toFixed(2)})`;
  }, [recipe.adjustments.warmth, showOriginal]);

  const vignetteOpacity = showOriginal
    ? 0
    : Math.min(0.6, recipe.adjustments.vignette / 150);

  const aspectStyle = useMemo(() => {
    switch (recipe.transform.aspectRatio) {
      case '1:1':
        return { aspectRatio: 1 };
      case '4:5':
        return { aspectRatio: 4 / 5 };
      case '16:9':
        return { aspectRatio: 16 / 9 };
      case '9:16':
        return { aspectRatio: 9 / 16 };
      default:
        return { width: '100%' as const, height: '100%' as const };
    }
  }, [recipe.transform.aspectRatio]);

  function handlePlaybackUpdate(status: AVPlaybackStatus) {
    if (!status.isLoaded) return;
    setIsPlaying(status.isPlaying);
    const sec = status.positionMillis / 1000;
    setPositionSec(sec);

    if (recipe.video && status.isPlaying) {
      if (sec >= recipe.video.trimEndSec) {
        videoRef.current
          ?.setPositionAsync(recipe.video.trimStartSec * 1000)
          .catch(() => {});
      }
    }
  }

  async function togglePlayPause() {
    if (!videoRef.current) return;
    if (isPlaying) {
      await videoRef.current.pauseAsync();
    } else {
      if (recipe.video && positionSec < recipe.video.trimStartSec) {
        await videoRef.current.setPositionAsync(recipe.video.trimStartSec * 1000);
      }
      await videoRef.current.playAsync();
    }
  }

  return (
    <View style={styles.stage}>
      <View style={[styles.mediaFrame, aspectStyle]}>
        <View style={[styles.mediaInner, { transform: transformStyle }]}>
          {isVideo ? (
            <Video
              ref={videoRef}
              source={{ uri: project.originalUrl }}
              style={styles.media}
              resizeMode={ResizeMode.CONTAIN}
              isLooping
              onPlaybackStatusUpdate={handlePlaybackUpdate}
            />
          ) : (
            <Image
              source={{ uri: project.originalUrl }}
              style={styles.media}
              resizeMode="contain"
            />
          )}

          {/* Filter tint layer */}
          {!showOriginal && preset.overlayOpacity > 0 ? (
            <View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFillObject,
                {
                  backgroundColor: preset.overlayColor,
                  opacity: preset.overlayOpacity * (recipe.filterIntensity / 100),
                },
              ]}
            />
          ) : null}

          {/* Brightness / Exposure layer */}
          {brightnessOverlay ? (
            <View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFillObject,
                { backgroundColor: brightnessOverlay },
              ]}
            />
          ) : null}

          {/* Warmth / Temperature layer */}
          {warmthOverlay ? (
            <View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFillObject,
                { backgroundColor: warmthOverlay },
              ]}
            />
          ) : null}

          {/* Vignette border approximation */}
          {vignetteOpacity > 0.02 ? (
            <View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFillObject,
                styles.vignetteFrame,
                { borderColor: `rgba(0,0,0,${vignetteOpacity.toFixed(2)})` },
              ]}
            />
          ) : null}
        </View>

        {/* Custom Text Overlays */}
        {!showOriginal &&
          recipe.textOverlays.map((overlay) => (
            <View
              key={overlay.id}
              pointerEvents="none"
              style={[
                styles.textOverlayWrap,
                { top: `${Math.round(overlay.positionY * 100)}%` },
              ]}
            >
              <Text
                style={[
                  styles.textOverlay,
                  {
                    color: overlay.color,
                    fontSize: overlay.fontSize,
                    backgroundColor: overlay.backgroundColor ?? 'rgba(0,0,0,0.45)',
                  },
                ]}
              >
                {overlay.text}
              </Text>
            </View>
          ))}

        {/* Synchronized Video Captions */}
        {!showOriginal && activeCaption ? (
          <View pointerEvents="none" style={styles.captionWrap}>
            <Text style={styles.captionText}>{activeCaption.text}</Text>
          </View>
        ) : null}
      </View>

      {/* Video Play/Pause & Timecode Overlay */}
      {isVideo ? (
        <View style={styles.videoControls}>
          <Pressable onPress={togglePlayPause} style={styles.playBtn}>
            <Ionicons
              name={isPlaying ? 'pause' : 'play'}
              size={18}
              color="#FFFFFF"
            />
          </Pressable>
          <Text style={styles.timecode}>
            {formatDuration(positionSec)} /{' '}
            {formatDuration(project.metadata.durationSec ?? 15)}
          </Text>
          {recipe.video ? (
            <Text style={styles.speedPill}>{recipe.video.playbackSpeed}x</Text>
          ) : null}
        </View>
      ) : null}

      {/* Hold-to-Compare Before/After Button */}
      <Pressable
        onPressIn={() => setShowOriginal(true)}
        onPressOut={() => setShowOriginal(false)}
        style={styles.compareBtn}
      >
        <Ionicons name="contrast-outline" size={14} color="#FFFFFF" />
        <Text style={styles.compareLabel}>
          {showOriginal ? 'ORIGINAL' : 'HOLD: COMPARE'}
        </Text>
      </Pressable>

      {/* Active AI Processing HUD */}
      {isAIProcessing ? (
        <View style={styles.aiHud}>
          <ActivityIndicator size="large" color={COLORS.accent} />
          <Text style={styles.aiHudTitle}>
            {aiStatusText || 'Running Cloud AI Engine...'}
          </Text>
          <View style={styles.aiHudTrack}>
            <View style={[styles.aiHudFill, { width: `${aiProgress}%` }]} />
          </View>
          <Text style={styles.aiHudPct}>{aiProgress}%</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    flex: 1,
    backgroundColor: '#05060A',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  mediaFrame: {
    maxWidth: '100%',
    maxHeight: '100%',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mediaInner: {
    width: '100%',
    height: '100%',
  },
  media: {
    width: '100%',
    height: '100%',
  },
  vignetteFrame: {
    borderWidth: 26,
  },
  textOverlayWrap: {
    position: 'absolute',
    left: SPACING.md,
    right: SPACING.md,
    alignItems: 'center',
  },
  textOverlay: {
    fontWeight: '700',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.sm,
    overflow: 'hidden',
    textAlign: 'center',
  },
  captionWrap: {
    position: 'absolute',
    bottom: 52,
    left: SPACING.lg,
    right: SPACING.lg,
    alignItems: 'center',
  },
  captionText: {
    ...TYPOGRAPHY.bodyMedium,
    color: '#FFFFFF',
    backgroundColor: 'rgba(0,0,0,0.72)',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 2,
    borderRadius: RADIUS.sm,
    textAlign: 'center',
  },
  videoControls: {
    position: 'absolute',
    bottom: SPACING.md,
    left: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.overlayDark,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: SPACING.xs + 2,
    borderRadius: RADIUS.pill,
  },
  playBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timecode: {
    ...TYPOGRAPHY.caption,
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
  },
  speedPill: {
    ...TYPOGRAPHY.micro,
    color: COLORS.accent,
    paddingHorizontal: 6,
  },
  compareBtn: {
    position: 'absolute',
    bottom: SPACING.md,
    right: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.overlayDark,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 2,
    borderRadius: RADIUS.pill,
  },
  compareLabel: {
    ...TYPOGRAPHY.micro,
    color: '#FFFFFF',
  },
  aiHud: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(8, 10, 18, 0.84)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xxl,
    gap: SPACING.md,
  },
  aiHudTitle: {
    ...TYPOGRAPHY.h3,
    color: '#FFFFFF',
    textAlign: 'center',
  },
  aiHudTrack: {
    width: '72%',
    height: 8,
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: RADIUS.pill,
    overflow: 'hidden',
  },
  aiHudFill: {
    height: '100%',
    backgroundColor: COLORS.accent,
  },
  aiHudPct: {
    ...TYPOGRAPHY.caption,
    color: COLORS.accent,
  },
});
