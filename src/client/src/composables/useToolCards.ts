import { computed, reactive, watch, type ComputedRef, type InjectionKey } from 'vue';
import type { TimelineItem, ToolItem } from '../types';

export interface ToolCardsContext {
  toolItems: ComputedRef<ToolItem[]>;
  anyClosed: ComputedRef<boolean>;
  isOpen(id: string): boolean;
  isRendered(id: string): boolean;
  toggleTool(id: string): void;
  openTool(id: string): void;
  toggleAllTools(): void;
}

export const TOOL_CARDS_KEY: InjectionKey<ToolCardsContext> = Symbol('tool-cards');

export function useToolCards(items: ComputedRef<TimelineItem[]>): ToolCardsContext {
  const openIds = reactive(new Set<string>());
  const renderedIds = reactive(new Set<string>());

  const toolItems = computed(() => items.value.filter((item): item is ToolItem => item.kind === 'tool'));

  function reset(): void {
    openIds.clear();
    renderedIds.clear();
    for (const item of toolItems.value) {
      if (item.name === 'AskUserQuestion' || item.name === 'ExitPlanMode') {
        openIds.add(item.id);
        renderedIds.add(item.id);
      }
    }
  }

  watch(items, reset, { immediate: true });

  const anyClosed = computed(() => toolItems.value.some((item) => !openIds.has(item.id)));

  function isOpen(id: string): boolean {
    return openIds.has(id);
  }

  function isRendered(id: string): boolean {
    return renderedIds.has(id);
  }

  function openTool(id: string): void {
    openIds.add(id);
    renderedIds.add(id);
  }

  function toggleTool(id: string): void {
    if (openIds.has(id)) {
      openIds.delete(id);
    } else {
      openTool(id);
    }
  }

  function toggleAllTools(): void {
    const anyClosedNow = toolItems.value.some((item) => !openIds.has(item.id));
    if (anyClosedNow) {
      for (const item of toolItems.value) openTool(item.id);
    } else {
      for (const item of toolItems.value) openIds.delete(item.id);
    }
  }

  return { toolItems, anyClosed, isOpen, isRendered, toggleTool, openTool, toggleAllTools };
}
