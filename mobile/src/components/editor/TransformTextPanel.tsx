import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/theme';
import { TextOverlay, TransformState } from '@/types/domain';

const ASPECT_RATIOS: TransformState['aspectRatio'][] = [
  'original',
  '1:1',
  '4:5',
  '16:9',
  '9:16',
];

export interface TransformTextPanelProps {
  transform: TransformState;
  textOverlays: TextOverlay[];
  onRotate: () => void;
  onUpdateTransform: (partial: Partial<TransformState>) => void;
  onAddText: (overlay: Omit<TextOverlay, 'id'>) => void;
  onRemoveText: (id: string) => void;
}

export function TransformTextPanel({
  transform,
  textOverlays,
  onRotate,
  onUpdateTransform,
  onAddText,
  onRemoveText,
}: TransformTextPanelProps) {
  const [draftText, setDraftText] = useState('');

  function handleAddText() {
    if (!draftText.trim()) return;
    onAddText({
      text: draftText.trim(),
      color: '#FFFFFF',
      fontSize: 20,
      positionY: 0.78,
      backgroundColor: 'rgba(11, 13, 20, 0.65)',
    });
    setDraftText('');
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.actionsRow}>
        <ActionTile icon="refresh" label={`Rotate (${transform.rotation}°)`} onPress={onRotate} />
        <ActionTile
          icon="swap-horizontal"
          label="Flip H"
          active={transform.flipHorizontal}
          onPress={() =>
            onUpdateTransform({ flipHorizontal: !transform.flipHorizontal })
          }
        />
        <ActionTile
          icon="swap-vertical"
          label="Flip V"
          active={transform.flipVertical}
          onPress={() =>
            onUpdateTransform({ flipVertical: !transform.flipVertical })
          }
        />
      </View>

      <Text style={styles.label}>Aspect Ratio</Text>
      <View style={styles.ratioRow}>
        {ASPECT_RATIOS.map((ratio) => {
          const active = transform.aspectRatio === ratio;
          return (
            <Pressable
              key={ratio}
              onPress={() => onUpdateTransform({ aspectRatio: ratio })}
              style={[styles.ratioPill, active && styles.ratioPillActive]}
            >
              <Text style={[styles.ratioText, active && styles.ratioTextActive]}>
                {ratio === 'original' ? 'Free' : ratio}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.label}>Text Overlay</Text>
      <View style={styles.textInputRow}>
        <TextInput
          value={draftText}
          onChangeText={setDraftText}
          placeholder="Add title or watermark..."
          placeholderTextColor={COLORS.textMuted}
          style={styles.textInput}
        />
        <Pressable onPress={handleAddText} style={styles.addBtn}>
          <Ionicons name="add" size={20} color="#FFFFFF" />
        </Pressable>
      </View>

      {textOverlays.length > 0 ? (
        <View style={styles.overlayList}>
          {textOverlays.map((item) => (
            <View key={item.id} style={styles.overlayChip}>
              <Text style={styles.overlayChipText} numberOfLines={1}>
                {item.text}
              </Text>
              <Pressable onPress={() => onRemoveText(item.id)}>
                <Ionicons name="close-circle" size={18} color={COLORS.danger} />
              </Pressable>
            </View>
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}

function ActionTile({
  icon,
  label,
  active,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  active?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.tile, active && styles.tileActive]}
    >
      <Ionicons
        name={icon}
        size={18}
        color={active ? COLORS.primaryLight : COLORS.textPrimary}
      />
      <Text style={styles.tileText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: SPACING.lg,
    gap: SPACING.md,
    paddingBottom: SPACING.sm,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  tile: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: SPACING.sm + 2,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  tileActive: {
    borderColor: COLORS.primary,
    backgroundColor: `${COLORS.primary}22`,
  },
  tileText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textPrimary,
  },
  label: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  ratioRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  ratioPill: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  ratioPillActive: {
    borderColor: COLORS.primary,
    backgroundColor: `${COLORS.primary}24`,
  },
  ratioText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  ratioTextActive: {
    color: COLORS.primaryLight,
    fontWeight: '700',
  },
  textInputRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  textInput: {
    flex: 1,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    color: COLORS.textPrimary,
    height: 40,
    fontSize: 13,
  },
  addBtn: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  overlayList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  overlayChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.surfaceElevated,
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },
  overlayChipText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textPrimary,
    maxWidth: 140,
  },
});
