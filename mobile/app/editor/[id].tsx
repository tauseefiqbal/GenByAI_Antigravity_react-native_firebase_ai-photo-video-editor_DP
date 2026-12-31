import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/context/AuthContext';
import { useEditorState } from '@/hooks/useEditorState';
import { useAIJob } from '@/hooks/useAIJob';
import { getProjectById, saveProjectEdits } from '@/services/projectService';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '@/constants/theme';
import {
  AIOperationType,
  createDefaultEditRecipe,
  MediaProject,
} from '@/types/domain';
import { EditorCanvas } from '@/components/editor/EditorCanvas';
import { AIToolsPanel } from '@/components/editor/AIToolsPanel';
import { FilterStrip } from '@/components/editor/FilterStrip';
import { AdjustmentPanel } from '@/components/editor/AdjustmentPanel';
import { TransformTextPanel } from '@/components/editor/TransformTextPanel';
import { VideoTimeline } from '@/components/editor/VideoTimeline';
import { ExportModal } from '@/components/editor/ExportModal';

type ToolTab = 'ai' | 'filters' | 'adjust' | 'transform' | 'timeline';

export default function EditorScreen() {
  const { id, initialTab, initialTool } = useLocalSearchParams<{
    id: string;
    initialTab?: ToolTab;
    initialTool?: AIOperationType;
  }>();
  const { session } = useAuth();

  const [project, setProject] = useState<MediaProject | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [exportVisible, setExportVisible] = useState(false);
  const [aiBanner, setAiBanner] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<ToolTab>(initialTab || 'ai');

  const editor = useEditorState(
    createDefaultEditRecipe('photo'),
    project?.mediaType ?? 'photo',
    project?.metadata.durationSec
  );
  const aiJob = useAIJob();

  useEffect(() => {
    let active = true;
    if (!id || !session) return;

    getProjectById(id, session.uid, session.isDemo)
      .then((loaded) => {
        if (!active) return;
        if (!loaded) {
          Alert.alert('Not Found', 'This project could not be loaded.');
          router.back();
          return;
        }
        setProject(loaded);
        editor.loadRecipe(loaded.edits);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        Alert.alert('Error', err instanceof Error ? err.message : 'Failed to load project.');
        router.back();
      });

    return () => {
      active = false;
    };
  }, [id, session]);

  async function handleSave(overrideRecipe = editor.recipe, extra?: Partial<MediaProject>) {
    if (!project || !session) return;
    try {
      setSaving(true);
      await saveProjectEdits({
        projectId: project.id,
        userId: session.uid,
        edits: overrideRecipe,
        status: extra?.status,
        exportedUrl: extra?.exportedUrl,
        aiHistory: extra?.aiHistory,
        tags: extra?.tags,
        isDemo: session.isDemo,
      });
      setProject((prev) =>
        prev
          ? {
              ...prev,
              edits: overrideRecipe,
              ...(extra ?? {}),
              updatedAt: Date.now(),
            }
          : prev
      );
      editor.markSaved();
    } catch (err) {
      Alert.alert(
        'Save Failed',
        err instanceof Error ? err.message : 'Could not save project edits.'
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleRunAITool(params: {
    operation: AIOperationType;
    prompt?: string;
    intensity: number;
  }) {
    if (!project) return;
    const completed = await aiJob.runOperation({
      project,
      operation: params.operation,
      prompt: params.prompt,
      intensity: params.intensity,
    });

    if (completed?.result) {
      const updatedRecipe = editor.applyAIResult(completed.result);
      const nextHistory = Array.from(new Set([...project.aiHistory, params.operation]));
      const nextTags = Array.from(
        new Set([...project.tags, ...(completed.result.detectedTags ?? [])])
      );
      setAiBanner(completed.result.summary);
      await handleSave(updatedRecipe, {
        status: 'ready',
        aiHistory: nextHistory,
        tags: nextTags,
      });
    } else if (aiJob.error) {
      Alert.alert('AI Processing Error', aiJob.error);
    }
  }

  if (loading || !project || !session) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Loading studio workspace...</Text>
      </View>
    );
  }

  const tabs: Array<{
    id: ToolTab;
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
  }> = [
    { id: 'ai', label: 'AI Magic', icon: 'sparkles' },
    { id: 'filters', label: 'Filters', icon: 'color-filter-outline' },
    { id: 'adjust', label: 'Adjust', icon: 'options-outline' },
    { id: 'transform', label: 'Transform', icon: 'crop-outline' },
    ...(project.mediaType === 'video'
      ? [{ id: 'timeline' as const, label: 'Timeline', icon: 'film-outline' as const }]
      : []),
  ];

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      {/* Top Studio Toolbar */}
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn}>
          <Ionicons name="chevron-back" size={22} color={COLORS.textPrimary} />
        </Pressable>

        <View style={styles.titleBox}>
          <Text style={styles.projectTitle} numberOfLines={1}>
            {project.title}
          </Text>
          <Text style={styles.projectSub}>
            {project.mediaType.toUpperCase()} {editor.dirty ? '· Unsaved' : '· Synced'}
          </Text>
        </View>

        <View style={styles.topActions}>
          <Pressable
            onPress={editor.undo}
            disabled={!editor.canUndo}
            style={[styles.iconBtn, !editor.canUndo && styles.disabledBtn]}
          >
            <Ionicons name="arrow-undo" size={18} color={COLORS.textPrimary} />
          </Pressable>
          <Pressable
            onPress={editor.redo}
            disabled={!editor.canRedo}
            style={[styles.iconBtn, !editor.canRedo && styles.disabledBtn]}
          >
            <Ionicons name="arrow-redo" size={18} color={COLORS.textPrimary} />
          </Pressable>
          <Pressable
            onPress={() => handleSave()}
            disabled={saving}
            style={styles.saveBtn}
          >
            <Text style={styles.saveText}>{saving ? '...' : 'Save'}</Text>
          </Pressable>
          <Pressable
            onPress={() => setExportVisible(true)}
            style={styles.exportBtn}
          >
            <Ionicons name="share-outline" size={16} color="#FFFFFF" />
            <Text style={styles.exportText}>Export</Text>
          </Pressable>
        </View>
      </View>

      {/* Live Preview Canvas */}
      <EditorCanvas
        project={project}
        recipe={editor.recipe}
        isAIProcessing={aiJob.isRunning}
        aiProgress={aiJob.activeJob?.progress ?? 20}
        aiStatusText={
          aiJob.activeJob
            ? `Running ${aiJob.activeJob.operation.replace('_', ' ')}...`
            : undefined
        }
      />

      {/* AI Completion Feedback Banner */}
      {aiBanner ? (
        <View style={styles.banner}>
          <Ionicons name="sparkles" size={15} color={COLORS.accent} />
          <Text style={styles.bannerText} numberOfLines={2}>
            {aiBanner}
          </Text>
          <Pressable onPress={() => setAiBanner(null)}>
            <Ionicons name="close" size={16} color={COLORS.textMuted} />
          </Pressable>
        </View>
      ) : null}

      {/* Active Tool Control Tray */}
      <View style={styles.tray}>
        {activeTab === 'ai' ? (
          <AIToolsPanel
            mediaType={project.mediaType}
            initialTool={initialTool}
            isRunning={aiJob.isRunning}
            onRunTool={handleRunAITool}
          />
        ) : null}

        {activeTab === 'filters' ? (
          <FilterStrip
            selectedId={editor.recipe.filterId}
            onSelect={editor.selectFilter}
          />
        ) : null}

        {activeTab === 'adjust' ? (
          <AdjustmentPanel
            adjustments={editor.recipe.adjustments}
            onChange={editor.updateAdjustment}
          />
        ) : null}

        {activeTab === 'transform' ? (
          <TransformTextPanel
            transform={editor.recipe.transform}
            textOverlays={editor.recipe.textOverlays}
            onRotate={editor.rotateClockwise}
            onUpdateTransform={editor.updateTransform}
            onAddText={editor.addTextOverlay}
            onRemoveText={editor.removeTextOverlay}
          />
        ) : null}

        {activeTab === 'timeline' && editor.recipe.video ? (
          <VideoTimeline
            durationSec={project.metadata.durationSec ?? 15}
            video={editor.recipe.video}
            onChange={editor.updateVideoState}
          />
        ) : null}
      </View>

      {/* Bottom Studio Mode Selector */}
      <View style={styles.bottomTabs}>
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <Pressable
              key={tab.id}
              onPress={() => setActiveTab(tab.id)}
              style={styles.bottomTab}
            >
              <Ionicons
                name={tab.icon}
                size={20}
                color={active ? COLORS.primaryLight : COLORS.textMuted}
              />
              <Text
                style={[styles.bottomTabText, active && styles.bottomTabTextActive]}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
        <Pressable
          onPress={() =>
            Alert.alert('Reset Edits', 'Reset all adjustments and filters to original?', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Reset', style: 'destructive', onPress: editor.reset },
            ])
          }
          style={styles.bottomTab}
        >
          <Ionicons name="refresh-outline" size={20} color={COLORS.textMuted} />
          <Text style={styles.bottomTabText}>Reset</Text>
        </Pressable>
      </View>

      <ExportModal
        visible={exportVisible}
        project={project}
        recipe={editor.recipe}
        userId={session.uid}
        isDemo={session.isDemo}
        onClose={() => setExportVisible(false)}
        onExportComplete={async (exportedUrl) => {
          await handleSave(editor.recipe, {
            status: 'exported',
            exportedUrl,
          });
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loadingScreen: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.md,
  },
  loadingText: {
    ...TYPOGRAPHY.bodyMedium,
    color: COLORS.textSecondary,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabledBtn: {
    opacity: 0.35,
  },
  titleBox: {
    flex: 1,
    marginHorizontal: SPACING.sm,
  },
  projectTitle: {
    ...TYPOGRAPHY.h3,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  projectSub: {
    ...TYPOGRAPHY.micro,
    color: COLORS.textMuted,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  saveBtn: {
    paddingHorizontal: SPACING.sm + 2,
    height: 34,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textPrimary,
    fontWeight: '600',
  },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: SPACING.md,
    height: 34,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.primary,
  },
  exportText: {
    ...TYPOGRAPHY.caption,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.surfaceElevated,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    borderTopWidth: 1,
    borderColor: COLORS.border,
  },
  bannerText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textPrimary,
    flex: 1,
  },
  tray: {
    backgroundColor: COLORS.surface,
    paddingVertical: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
    maxHeight: 270,
  },
  bottomTabs: {
    flexDirection: 'row',
    backgroundColor: '#0E111B',
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
    paddingVertical: SPACING.sm,
  },
  bottomTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  bottomTabText: {
    ...TYPOGRAPHY.micro,
    fontSize: 10,
    color: COLORS.textMuted,
  },
  bottomTabTextActive: {
    color: COLORS.primaryLight,
  },
});
