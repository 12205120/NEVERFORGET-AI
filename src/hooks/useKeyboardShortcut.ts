import { useEffect } from 'react';

interface ShortcutOptions {
  key: string;
  metaOrCtrl?: boolean;
  enabled?: boolean;
}

export function useKeyboardShortcut(
  options: ShortcutOptions,
  callback: (event: KeyboardEvent) => void,
): void {
  const { key, metaOrCtrl = false, enabled = true } = options;

  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const matchesKey = event.key.toLowerCase() === key.toLowerCase();
      const matchesModifier = metaOrCtrl ? event.metaKey || event.ctrlKey : true;

      if (matchesKey && matchesModifier) {
        event.preventDefault();
        callback(event);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [key, metaOrCtrl, enabled, callback]);
}
