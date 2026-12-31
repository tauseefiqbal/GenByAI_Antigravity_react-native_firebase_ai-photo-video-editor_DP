import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Slider from '@react-native-community/slider';
import { Ionicons } from '@expo/vector-icons';
import { AIToolDefinition, getToolsForMedia } from '@/constants/aiTools';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/theme';
import { AIOperationType, MediaType } from '@/types/domain';
import { Button } from '@/components/ui/Button';

export interface AIToolsPanelProps {
  mediaType: MediaType;
  initialTool?: AIOperationType;
  isRunning: boolean;
  onRunTool: (params: {
    operation: AIOperationType;
    prompt?: string;
    intensity: number;
  }) => void;
}

export function AIToolsPanel({
  mediaType,
  initialTool,
  isRunning,
  onRunTool,
}: AIToolsPanelProps) {
  const tools = getToolsForMedia(mediaType);
  const [selected, setSelected] = useState<AIToolDefinition>(
    tools.find((t) => t.id === initialTool) ?? tools[0]
  );
  const [intensity, setIntensity] = useState(80);
  const [prompt, setPrompt] = useState('');

  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.toolRow}
      >
        {tools.map((tool) => {
          const active = selected.id === tool.id;
          return (
            <Pressable
              key={tool.id}
              onPress={() => setSelected(tool)}
              style={[
                styles.toolPill,
                active && {
                  borderColor: tool.accentColor,
                  backgroundColor: `${tool.accentColor}20`,
                },
              ]}
            >
              <Ionicons
                name={tool.icon as keyof typeof Ionicons.glyphMap}
                size={18}
                color={active ? tool.accentColor : COLORS.textSecondary}
              />
              <Text style={[styles.toolName, active && { color: '#FFFFFF' }]}>
                {tool.shortTitle}
              </Text>
              <Text style={styles.costText}>{tool.creditCost} cr</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.detailCard}>
        <Text style={styles.detailTitle}>{selected.title}</Text>
        <Text style={styles.detailDesc}>{selected.description}</Text>

        {selected.supportsPrompt ? (
          <TextInput
            value={prompt}
            onChangeText={setPrompt}
            placeholder={selected.promptPlaceholder}
            placeholderTextColor={COLORS.textMuted}
            style={styles.promptInput}
          />
        ) : null}

        <View style={styles.sliderRow}>
          <Text style={styles.sliderLabel}>AI Intensity</Text>
          <Text style={styles.sliderValue}>{Math.round(intensity)}%</Text>
        </View>
        <Slider
          minimumValue={20}
          maximumValue={100}
          step={5}
          value={intensity}
          onValueChange={setIntensity}
          minimumTrackTintColor={selected.accentColor}
          maximumTrackTintColor={COLORS.border}
          thumbTintColor={selected.accentColor}
        />

        <Button
          title={`Apply ${selected.shortTitle} (${selected.creditCost} Credit${selected.creditCost > 1 ? 's' : ''})`}
          icon="sparkles"
          loading={isRunning}
          onPress={() =>
            onRunTool({
              operation: selected.id,
              prompt: prompt.trim() || undefined,
              intensity: Math.round(intensity),
            })
          }
          style={styles.applyBtn}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: SPACING.md,
  },
  toolRow: {
    gap: SPACING.sm,
    paddingHorizontal: SPACING.lg,
  },
  toolPill: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    minWidth: 78,
  },
  toolName: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  costText: {
    ...TYPOGRAPHY.micro,
    color: COLORS.textMuted,
    fontSize: 10,
  },
  detailCard: {
    marginHorizontal: SPACING.lg,
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  detailTitle: {
    ...TYPOGRAPHY.h3,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  detailDesc: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
    marginBottom: SPACING.sm,
  },
  promptInput: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.sm,
    color: COLORS.textPrimary,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontSize: 13,
    marginBottom: SPACING.sm,
  },
  sliderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  sliderLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  sliderValue: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textPrimary,
    fontWeight: '700',
  },
  applyBtn: {
    marginTop: SPACING.sm,
    minHeight: 42,
  },
});
