import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Slider from '@react-native-community/slider';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/theme';
import { ColorAdjustments } from '@/types/domain';

interface SliderDef {
  key: keyof ColorAdjustments;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  min: number;
  max: number;
}

const ADJUSTMENT_CONTROLS: SliderDef[] = [
  { key: 'brightness', label: 'Brightness', icon: 'sunny-outline', min: -100, max: 100 },
  { key: 'contrast', label: 'Contrast', icon: 'contrast-outline', min: -100, max: 100 },
  { key: 'saturation', label: 'Saturation', icon: 'color-fill-outline', min: -100, max: 100 },
  { key: 'exposure', label: 'Exposure', icon: 'aperture-outline', min: -100, max: 100 },
  { key: 'warmth', label: 'Warmth', icon: 'thermometer-outline', min: -100, max: 100 },
  { key: 'sharpness', label: 'Sharpness', icon: 'triangle-outline', min: 0, max: 100 },
  { key: 'vignette', label: 'Vignette', icon: 'ellipse-outline', min: 0, max: 100 },
  { key: 'highlights', label: 'Highlights', icon: 'flashlight-outline', min: -100, max: 100 },
  { key: 'shadows', label: 'Shadows', icon: 'moon-outline', min: -100, max: 100 },
];

export interface AdjustmentPanelProps {
  adjustments: ColorAdjustments;
  onChange: (key: keyof ColorAdjustments, value: number) => void;
}

export function AdjustmentPanel({ adjustments, onChange }: AdjustmentPanelProps) {
  const [activeKey, setActiveKey] = useState<keyof ColorAdjustments>('brightness');
  const activeControl =
    ADJUSTMENT_CONTROLS.find((c) => c.key === activeKey) ?? ADJUSTMENT_CONTROLS[0];
  const currentValue = adjustments[activeControl.key];

  return (
    <View style={styles.container}>
      <View style={styles.sliderBox}>
        <View style={styles.sliderHeader}>
          <Text style={styles.sliderTitle}>{activeControl.label}</Text>
          <View style={styles.valueRow}>
            <Text style={styles.sliderValue}>
              {currentValue > 0 ? `+${currentValue}` : currentValue}
            </Text>
            {currentValue !== 0 ? (
              <Pressable onPress={() => onChange(activeControl.key, 0)}>
                <Text style={styles.resetLink}>Reset</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
        <Slider
          minimumValue={activeControl.min}
          maximumValue={activeControl.max}
          step={1}
          value={currentValue}
          onSlidingComplete={(val) => onChange(activeControl.key, val)}
          minimumTrackTintColor={COLORS.primaryLight}
          maximumTrackTintColor={COLORS.border}
          thumbTintColor={COLORS.primaryLight}
        />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipsRow}
      >
        {ADJUSTMENT_CONTROLS.map((ctrl) => {
          const active = ctrl.key === activeKey;
          const modified = adjustments[ctrl.key] !== 0;
          return (
            <Pressable
              key={ctrl.key}
              onPress={() => setActiveKey(ctrl.key)}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Ionicons
                name={ctrl.icon}
                size={18}
                color={active ? COLORS.primaryLight : COLORS.textSecondary}
              />
              <Text style={[styles.chipLabel, active && styles.chipLabelActive]}>
                {ctrl.label}
              </Text>
              {modified ? <View style={styles.dot} /> : null}
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: SPACING.md,
  },
  sliderBox: {
    paddingHorizontal: SPACING.lg,
  },
  sliderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  sliderTitle: {
    ...TYPOGRAPHY.h3,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  sliderValue: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primaryLight,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  resetLink: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
  },
  chipsRow: {
    paddingHorizontal: SPACING.lg,
    gap: SPACING.sm,
  },
  chip: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    minWidth: 74,
  },
  chipActive: {
    borderColor: COLORS.primary,
    backgroundColor: `${COLORS.primary}20`,
  },
  chipLabel: {
    ...TYPOGRAPHY.micro,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  chipLabelActive: {
    color: COLORS.textPrimary,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: COLORS.accent,
    marginTop: 3,
  },
});
