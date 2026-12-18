import type { IconName } from '../icons';
import type { QuestionSpec, ToolItem } from '../types';
import { plural, shortPath } from './format';

export const TOOL_ICONS: Record<string, IconName> = {
  Bash: 'terminal',
  Read: 'eye',
  Write: 'filePlus',
  Edit: 'filePen',
  AskUserQuestion: 'question',
  ExitPlanMode: 'listTree',
  WebFetch: 'globe',
  WebSearch: 'search',
  Skill: 'sparkles',
  ToolSearch: 'wrench',
  DesignSync: 'layers',
  Artifact: 'artifact',
};

export function toolIconName(name: string): IconName {
  return TOOL_ICONS[name] ?? 'wrench';
}

export function asQuestions(value: unknown): QuestionSpec[] {
  return Array.isArray(value) ? (value as QuestionSpec[]) : [];
}

export function toolSummary(item: ToolItem): string {
  const inp = item.input;
  switch (item.name) {
    case 'Bash': {
      const desc = inp.description ? String(inp.description) : '';
      const cmd = String(inp.command || '').split('\n')[0].trim();
      return desc || cmd || 'команда';
    }
    case 'Read': {
      let s = shortPath(inp.file_path);
      if (inp.offset || inp.limit) {
        const start = Number(inp.offset) || 1;
        s += ` · строки ${start}${inp.limit ? '–' + (start + Number(inp.limit) - 1) : '+'}`;
      }
      return s || 'файл';
    }
    case 'Write':
      return shortPath(inp.file_path) || 'файл';
    case 'Edit':
      return shortPath(inp.file_path) + (inp.replace_all ? ' · все вхождения' : '');
    case 'AskUserQuestion': {
      const qs = asQuestions(inp.questions);
      if (!qs.length) return 'вопрос';
      return qs[0].question
        ? String(qs[0].question)
        : `${qs.length} ${plural(qs.length, 'вопрос', 'вопроса', 'вопросов')}`;
    }
    case 'ExitPlanMode':
      return 'план реализации';
    case 'WebFetch':
      return String(inp.url || 'URL');
    case 'WebSearch':
      return String(inp.query || 'запрос');
    case 'ToolSearch':
      return String(inp.query || 'поиск инструментов');
    case 'Skill':
      return [inp.skill, inp.args].filter(Boolean).join(' ') || 'навык';
    case 'DesignSync':
      return [inp.method, inp.path].filter(Boolean).join(' · ') || 'design';
    case 'Artifact':
      return [inp.action, inp.description || shortPath(inp.file_path)].filter(Boolean).join(' · ') || 'артефакт';
    default:
      return '';
  }
}
