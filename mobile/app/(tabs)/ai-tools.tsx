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
import { Ionicons } from '@expo/vector-icons';
import { AI_TOOLS_CATALOG, AIToolDefinition } from '@/constants/aiTools';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/theme';
import { useProjects } from '@/hooks/useProjects';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import {
  MediaPickerModal,
  PickedMediaPayload,
} from '@/components/media/MediaPickerModal';

export default function AIToolsHubScreen() {
  const { projects, createProject } = useProjects();
  const [pickerVisible, setPickerVisible] = useState(false);

  function launchTool(tool: AIToolDefinition) {
    const compatible = projects.find((p) => tool.supportedMedia.includes(p.mediaType));
    if (compatible) {
      router.push({
        pathname: '/editor/[id]',
        params: { id: compatible.id, initialTab: 'ai', initialTool: tool.id },
      });
      return;
    }

    Alert.alert(
      `Import a ${tool.supportedMedia.join(' or ')}`,
      `No compatible project found for ${tool.title}. Import media or load a sample to try it now.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Import Media', onPress: () => setPickerVisible(true) },
      ]
    );
  }

  async function handlePicked(payload: PickedMediaPayload) {
    const project = await createProject(payload);
    router.push({
      pathname: '/editor/[id]',
      params: { id: project.id, initialTab: 'ai' },
    });
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>AI Studio Suite</Text>
        <Text style={styles.subtitle}>
          Cloud-powered AI enhancements orchestrated via Firebase Functions & real-time job streaming.
        </Text>

        {AI_TOOLS_CATALOG.map((tool) => (
          <Pressable
            key={tool.id}
            onPress={() => launchTool(tool)}
            style={({ pressed }) => [pressed && { opacity: 0.9 }]}
          >
            <Card style={styles.toolCard}>
              <View style={styles.row}>
                <View
                  style={[styles.iconBox, { backgroundColor: `${tool.accentColor}22` }]}
                >
                  <Ionicons
                    name={tool.icon as keyof typeof Ionicons.glyphMap}
                    size={24}
                    color={tool.accentColor}
                  />
                </View>

                <View style={styles.info}>
                  <View style={styles.titleRow}>
                    <Text style={styles.toolTitle}>{tool.title}</Text>
                    <Badge label={`${tool.creditCost} CR`} color={tool.accentColor} />
                  </View>
                  <Text style={styles.toolDesc}>{tool.description}</Text>
                  <View style={styles.mediaTags}>
                    {tool.supportedMedia.map((m) => (
                      <Text key={m} style={styles.mediaTag}>
                        {m.toUpperCase()}
                      </Text>
                    ))}
                  </View>
                </View>
              </View>
            </Card>
          </Pressable>
        ))}
      </ScrollView>

      <MediaPickerModal
        visible={pickerVisible}
        onClose={() => setPickerVisible(false)}
        onPicked={handlePicked}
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
  title: {
    ...TYPOGRAPHY.h1,
    color: COLORS.textPrimary,
    marginBottom: SPACING.xs,
  },
  subtitle: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xl,
  },
  toolCard: {
    marginBottom: SPACING.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.md,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  toolTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.textPrimary,
  },
  toolDesc: {
    ...TYPOGRAPHY.body,
    fontSize: 13,
    color: COLORS.textSecondary,
    marginBottom: SPACING.sm,
  },
  mediaTags: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  mediaTag: {
    ...TYPOGRAPHY.micro,
    color: COLORS.textMuted,
    backgroundColor: COLORS.surfaceElevated,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: RADIUS.sm,
  },
});
