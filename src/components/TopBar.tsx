import React from 'react';
import { ClipboardPaste, Menu } from 'lucide-react';
import { WorkspaceView } from '../types/matrix';

interface TopBarProps {
  activeView: WorkspaceView;
  onChangeView: (view: WorkspaceView) => void;
  onOpenQuickAdd: () => void;
  onToggleMobileSidebar: () => void;
}

const NAV_ITEMS: { id: WorkspaceView; label: string }[] = [
  { id: 'wall', label: 'Dinding Layar' },
  { id: 'links', label: 'Kelola Link' },
  { id: 'distribution', label: 'Distribusi' },
  { id: 'io', label: 'Ekspor / Impor' },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeView,
  onChangeView,
  onOpenQuickAdd,
  onToggleMobileSidebar,
}) => {
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-8 px-4 lg:px-6 h-14 bg-[#0B0F17]/95 backdrop-blur-sm border-b border-slate-800/80">
      {/* Zone 1: Single-line Brand Wordmark + mobile drawer button */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onToggleMobileSidebar}
          className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-md text-slate-300 hover:text-white hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          aria-label="Buka panel kontrol"
        >
          <Menu className="w-5 h-5" />
        </button>
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onChangeView('wall');
          }}
          className="text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
        >
          LayarMatrix
        </a>
      </div>

      {/* Zone 2: Clean single-line navigation links */}
      <nav className="hidden md:flex items-center gap-6" aria-label="Navigasi utama">
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeView(item.id)}
              className={`relative py-4 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                isActive ? 'text-white' : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              {item.label}
              {isActive && (
                <span
                  className="absolute inset-x-0 bottom-0 h-0.5 bg-blue-500"
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Zone 3: Single primary action button */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onOpenQuickAdd}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 active:bg-blue-700 rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
        >
          <ClipboardPaste className="w-4 h-4" aria-hidden="true" />
          <span>Tempel Link</span>
        </button>
      </div>
    </header>
  );
};
