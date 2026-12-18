const copyTimers = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>();

export async function copyToClipboard(text: string): Promise<boolean> {
  let ok = false;
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      ok = true;
    }
  } catch {
    // fall back to execCommand below
  }
  if (!ok) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      ok = document.execCommand('copy');
      ta.remove();
    } catch {
      // ignore fallback errors
    }
  }
  return ok;
}

export async function copyFromButton(btn: HTMLElement, onError?: () => void): Promise<void> {
  const block = btn.closest('.codeblock');
  if (!block) return;
  const pre = block.querySelector<HTMLElement>('pre');
  const text = pre?.innerText ?? pre?.textContent ?? '';
  const ok = await copyToClipboard(text);
  if (!ok) {
    onError?.();
    return;
  }
  const label = btn.querySelector('span') ?? btn;
  const original = label.textContent ?? '';
  btn.classList.add('copied');
  label.textContent = 'Скопировано';
  const prev = copyTimers.get(btn);
  if (prev !== undefined) clearTimeout(prev);
  const timer = setTimeout(() => {
    btn.classList.remove('copied');
    label.textContent = original;
    copyTimers.delete(btn);
  }, 1400);
  copyTimers.set(btn, timer);
}
