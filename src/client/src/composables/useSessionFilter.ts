import { ref } from 'vue';

const filter = ref('');

export function resetSessionFilter(): void {
  filter.value = '';
}

export function useSessionFilter() {
  return { filter };
}
