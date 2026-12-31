import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/theme';
import { MediaMetadata, MediaType } from '@/types/domain';

export interface PickedMediaPayload {
  title: string;
  mediaType: MediaType;
  localUri: string;
  metadata: MediaMetadata;
}

export interface MediaPickerModalProps {
  visible: boolean;
  onClose: () => void;
  onPicked: (payload: PickedMediaPayload) => Promise<void>;
}

const SAMPLE_PHOTO: PickedMediaPayload = {
  title: 'Alpine Golden Peak',
  mediaType: 'photo',
  localUri:
    'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1400&q=85',
  metadata: {
    width: 1400,
    height: 933,
    sizeBytes: 1_620_000,
    mimeType: 'image/jpeg',
  },
};

const SAMPLE_VIDEO: PickedMediaPayload = {
  title: 'Cinematic Action Clip',
  mediaType: 'video',
  localUri:
    'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
  metadata: {
    width: 1280,
    height: 720,
    sizeBytes: 2_300_000,
    mimeType: 'video/mp4',
    durationSec: 15,
  },
};

export function MediaPickerModal({
  visible,
  onClose,
  onPicked,
}: MediaPickerModalProps) {
  const [busy, setBusy] = useState(false);

  async function handleLibraryPick(mediaType: MediaType) {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(
          'Permission Required',
          'Please grant photo library access to import photos or videos.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: mediaType === 'video' ? ['videos'] : ['images'],
        quality: 0.9,
      });

      if (result.canceled || !result.assets?.[0]) return;

      const asset = result.assets[0];
      setBusy(true);
      await onPicked({
        title:
          asset.fileName?.replace(/\.[^/.]+$/, '') ||
          `${mediaType === 'video' ? 'Video' : 'Photo'} ${new Date().toLocaleTimeString()}`,
        mediaType,
        localUri: asset.uri,
        metadata: {
          width: asset.width || 1080,
          height: asset.height || 1080,
          sizeBytes: asset.fileSize || 0,
          mimeType:
            asset.mimeType || (mediaType === 'video' ? 'video/mp4' : 'image/jpeg'),
          ...(asset.duration
            ? { durationSec: Math.max(1, Math.round(asset.duration / 1000)) }
            : mediaType === 'video'
            ? { durationSec: 15 }
            : {}),
        },
      });
      onClose();
    } catch (err) {
      Alert.alert(
        'Import Failed',
        err instanceof Error ? err.message : 'Unable to import selected media.'
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleCameraCapture() {
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(
          'Permission Required',
          'Please grant camera access to capture new media.'
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images', 'videos'],
        quality: 0.9,
      });

      if (result.canceled || !result.assets?.[0]) return;

      const asset = result.assets[0];
      const isVideo = asset.type === 'video';
      setBusy(true);
      await onPicked({
        title: `Capture ${new Date().toLocaleTimeString()}`,
        mediaType: isVideo ? 'video' : 'photo',
        localUri: asset.uri,
        metadata: {
          width: asset.width || 1080,
          height: asset.height || 1920,
          sizeBytes: asset.fileSize || 0,
          mimeType: asset.mimeType || (isVideo ? 'video/mp4' : 'image/jpeg'),
          ...(isVideo
            ? { durationSec: Math.max(1, Math.round((asset.duration ?? 10000) / 1000)) }
            : {}),
        },
      });
      onClose();
    } catch (err) {
      Alert.alert(
        'Camera Error',
        err instanceof Error ? err.message : 'Unable to launch camera.'
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleSample(sample: PickedMediaPayload) {
    try {
      setBusy(true);
      await onPicked(sample);
      onClose();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={busy ? undefined : onClose}>
        <Pressable style={styles.sheet} onPress={() => {}}>
          <View style={styles.handle} />
          <Text style={styles.title}>New AI Studio Project</Text>
          <Text style={styles.subtitle}>
            Import a photo or video from your device, capture live, or test with studio samples.
          </Text>

          {busy ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color={COLORS.primary} />
              <Text style={styles.loadingText}>Uploading & preparing workspace...</Text>
            </View>
          ) : (
            <View style={styles.options}>
              <OptionRow
                icon="image-outline"
                color={COLORS.primaryLight}
                title="Import Photo"
                subtitle="JPG, PNG, HEIC, WebP up to 25 MB"
                onPress={() => handleLibraryPick('photo')}
              />
              <OptionRow
                icon="videocam-outline"
                color={COLORS.accent}
                title="Import Video"
                subtitle="MP4, MOV up to 250 MB with trim & AI captions"
                onPress={() => handleLibraryPick('video')}
              />
              <OptionRow
                icon="camera-outline"
                color={COLORS.success}
                title="Capture with Camera"
                subtitle="Snap a photo or record a clip right now"
                onPress={handleCameraCapture}
              />
              <View style={styles.divider} />
              <OptionRow
                icon="sparkles-outline"
                color={COLORS.warning}
                title="Load Sample Photo"
                subtitle="Try AI Enhance, Filters & 4K Upscale instantly"
                onPress={() => handleSample(SAMPLE_PHOTO)}
              />
              <OptionRow
                icon="film-outline"
                color={COLORS.accentWarm}
                title="Load Sample Video"
                subtitle="Try AI Smart Trim, Captions & Color Grading"
                onPress={() => handleSample(SAMPLE_VIDEO)}
              />
            </View>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function OptionRow({
  icon,
  color,
  title,
  subtitle,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  title: string;
  subtitle: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.optionRow, pressed && styles.optionPressed]}
    >
      <View style={[styles.optionIcon, { backgroundColor: `${color}22` }]}>
        <Ionicons name={icon} size={22} color={color} />
      </View>
      <View style={styles.optionText}>
        <Text style={styles.optionTitle}>{title}</Text>
        <Text style={styles.optionSub}>{subtitle}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.68)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    padding: SPACING.xl,
    paddingBottom: SPACING.xxxl,
    borderTopWidth: 1,
    borderColor: COLORS.border,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.border,
    alignSelf: 'center',
    marginBottom: SPACING.lg,
  },
  title: {
    ...TYPOGRAPHY.h2,
    color: COLORS.textPrimary,
    marginBottom: SPACING.xs,
  },
  subtitle: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    marginBottom: SPACING.lg,
  },
  options: {
    gap: SPACING.sm,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  optionPressed: {
    opacity: 0.8,
  },
  optionIcon: {
    width: 42,
    height: 42,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  optionText: {
    flex: 1,
  },
  optionTitle: {
    ...TYPOGRAPHY.h3,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  optionSub: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: SPACING.xs,
  },
  loadingBox: {
    alignItems: 'center',
    paddingVertical: SPACING.xxxl,
    gap: SPACING.md,
  },
  loadingText: {
    ...TYPOGRAPHY.bodyMedium,
    color: COLORS.textSecondary,
  },
});
