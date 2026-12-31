import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { FILTER_PRESETS } from '@/constants/filters';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/theme';
import { FilterPresetId } from '@/types/domain';

export interface FilterStripProps {
  selectedId: FilterPresetId;
  onSelect: (id: FilterPresetId) => void;
}

export function FilterStrip({ selectedId, onSelect }: FilterStripProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {FILTER_PRESETS.map((preset) => {
        const active = preset.id === selectedId;
        return (
          <Pressable
            key={preset.id}
            onPress={() => onSelect(preset.id)}
            style={styles.item}
          >
            <View style={[styles.swatchRing, active && styles.swatchRingActive]}>
              <LinearGradient
                colors={preset.swatchColors}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.swatch}
              />
            </View>
            <Text style={[styles.name, active && styles.nameActive]}>
              {preset.name}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    gap: SPACING.md,
  },
  item: {
    alignItems: 'center',
    width: 68,
  },
  swatchRing: {
    padding: 3,
    borderRadius: RADIUS.md,
    borderWidth: 2,
    borderColor: 'transparent',
    marginBottom: SPACING.xs,
  },
  swatchRingActive: {
    borderColor: COLORS.primaryLight,
  },
  swatch: {
    width: 56,
    height: 56,
    borderRadius: RADIUS.sm + 2,
  },
  name: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  nameActive: {
    color: COLORS.textPrimary,
    fontWeight: '700',
  },
});
