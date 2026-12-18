import { nextTick, onBeforeUnmount, type Ref } from 'vue';
import type { ToolCardsContext } from './useToolCards';

function cssEscape(value: string): string {
  const cssApi = (window as Window & { CSS?: { escape?: (value: string) => string } }).CSS;
  if (cssApi && typeof cssApi.escape === 'function') return cssApi.escape(value);
  return value.replace(/["\\]/g, '\\$&');
}

export function useTimelineFocus(
  timelineRef: Ref<HTMLElement | null>,
  toolCards: ToolCardsContext,
) {
  let flashTimer: ReturnType<typeof setTimeout> | null = null;
  let flashTarget: HTMLElement | null = null;

  function locate(atUuid: string | null, toolId: string | null): HTMLElement | null {
    const root = timelineRef.value;
    if (!root) return null;
    if (toolId) {
      const byTool = root.querySelector<HTMLElement>(
        `.item[data-tool-id="${cssEscape(toolId)}"]`,
      );
      if (byTool) return byTool;
    }
    if (atUuid) {
      const byUuid = root.querySelector<HTMLElement>(`.item[data-uuid="${cssEscape(atUuid)}"]`);
      if (byUuid) return byUuid;
      const byResult = root.querySelector<HTMLElement>(
        `.item[data-result-uuid="${cssEscape(atUuid)}"]`,
      );
      if (byResult) return byResult;
    }
    return null;
  }

  async function focusTarget(atUuid: string | null, toolId: string | null): Promise<void> {
    let target = locate(atUuid, toolId);
    if (!target) return;
    const targetToolId = target.dataset.toolId;
    if (targetToolId && !toolCards.isOpen(targetToolId)) {
      toolCards.openTool(targetToolId);
      await nextTick();
      target = locate(atUuid, toolId) ?? target;
    }
    target.scrollIntoView({ block: 'center', behavior: 'auto' });
    if (flashTarget && flashTarget !== target) flashTarget.classList.remove('flash');
    target.classList.remove('flash');
    void target.offsetWidth;
    target.classList.add('flash');
    flashTarget = target;
    if (flashTimer !== null) clearTimeout(flashTimer);
    flashTimer = setTimeout(() => {
      target?.classList.remove('flash');
      if (flashTarget === target) flashTarget = null;
      flashTimer = null;
    }, 2400);
  }

  onBeforeUnmount(() => {
    if (flashTimer !== null) clearTimeout(flashTimer);
    if (flashTarget) flashTarget.classList.remove('flash');
  });

  return { focusTarget };
}
