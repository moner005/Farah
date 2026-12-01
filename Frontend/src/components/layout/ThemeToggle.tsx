import { Moon, Sun } from 'lucide-react';
import { useState } from 'react';
import { useLocale } from '@/i18n/useLocale';

export function ThemeToggle() {
  const { copy } = useLocale();
  const [dark, setDark] = useState(
    () => document.documentElement.dataset.theme === 'dark',
  );

  function toggle() {
    const next = dark ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    setDark(next === 'dark');
    try {
      localStorage.setItem('farah:theme', next);
    } catch {
      // The switch still works for the current page.
    }
  }

  const Icon = dark ? Sun : Moon;
  return (
    <button
      type="button"
      aria-pressed={dark}
      aria-label={copy.common.nightMode}
      title={dark ? copy.common.switchToLight : copy.common.switchToDark}
      onClick={toggle}
      className="border-gold/60 hover:bg-gold/15 grid size-11 shrink-0 place-items-center rounded-control border transition-colors"
    >
      <Icon aria-hidden="true" className="size-5" />
    </button>
  );
}
