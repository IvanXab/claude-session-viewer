import { enc } from './format';
import { useArchives } from '../composables/useArchives';
import { useRouter } from '../composables/useRouter';
import { useToast } from '../composables/useToast';

export function openMemoryLink(raw: string): void {
  const { currentRoot, currentRootData } = useArchives();
  const { navigate } = useRouter();
  const { showToast } = useToast();

  let target = String(raw || '').split('#')[0];
  try {
    target = decodeURIComponent(target);
  } catch {
    // keep raw target
  }
  target = target.replace(/^\.\//, '');
  const memory = currentRootData.value?.memory || [];
  const base = target.split('/').pop() || '';
  const file = memory.find((f) => f.name === target) || memory.find((f) => f.name === base);
  if (file && currentRoot.value) {
    navigate(`#/root/${enc(currentRoot.value)}/memory/${enc(file.name)}`);
  } else {
    showToast(`Файл «${target}» не найден в памяти`);
  }
}
