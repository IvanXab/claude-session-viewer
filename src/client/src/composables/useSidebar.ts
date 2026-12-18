import { ref } from 'vue';

const mobileOpen = ref(false);

export function openMobileSidebar(): void {
  mobileOpen.value = true;
}

export function closeMobileSidebar(): void {
  mobileOpen.value = false;
}

export function resetSidebar(): void {
  mobileOpen.value = false;
}

export function useSidebar() {
  return { mobileOpen, openMobileSidebar, closeMobileSidebar };
}
