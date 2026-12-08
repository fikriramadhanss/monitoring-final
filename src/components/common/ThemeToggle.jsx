import { useTheme } from '../../context/ThemeContext';
import { Sun, Moon } from 'lucide-react';
import clsx from 'clsx';

export default function ThemeToggle({ className }) {
  const { isDark, setTheme } = useTheme();

  return (
    <div
      className={clsx(
        'inline-flex items-center p-0.5 rounded-lg border transition-colors select-none shadow-xs',
        isDark
          ? 'bg-zinc-900 border-zinc-700 text-zinc-300'
          : 'bg-zinc-100 border-zinc-300 text-zinc-700',
        className
      )}
      role="group"
      aria-label="Pilih Tema"
    >
      {/* Light Option Button */}
      <button
        type="button"
        id="theme-light-btn"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setTheme('light');
        }}
        className={clsx(
          'flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer',
          !isDark
            ? 'bg-white text-zinc-900 shadow-sm border border-zinc-200'
            : 'text-zinc-400 hover:text-white hover:bg-zinc-800'
        )}
        title="Ganti ke Mode Terang"
        aria-pressed={!isDark}
      >
        <Sun className={clsx('w-3.5 h-3.5', !isDark ? 'text-amber-500' : 'text-zinc-400')} />
        <span className="hidden sm:inline">Terang</span>
      </button>

      {/* Dark Option Button */}
      <button
        type="button"
        id="theme-dark-btn"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setTheme('dark');
        }}
        className={clsx(
          'flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer',
          isDark
            ? 'bg-amber-500 text-navy-900 shadow-sm'
            : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-200/60'
        )}
        title="Ganti ke Mode Gelap"
        aria-pressed={isDark}
      >
        <Moon className={clsx('w-3.5 h-3.5', isDark ? 'text-white' : 'text-zinc-600')} />
        <span className="hidden sm:inline">Gelap</span>
      </button>
    </div>
  );
}
