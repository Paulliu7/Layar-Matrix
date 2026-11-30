import React from 'react';
import {
  Volume2,
  VolumeX,
  Play,
  Pause,
  RefreshCw,
  Timer,
  X,
} from 'lucide-react';
import {
  AspectMode,
  MatrixSettings,
  PlatformId,
  PlaybackStrategy,
  WorkspaceView,
} from '../types/matrix';
import { MAX_SCREENS, MIN_SCREENS, PLATFORM_META } from '../utils/urlParser';
import { PlatformIcon } from './PlatformIcon';

interface ControlSidebarProps {
  settings: MatrixSettings;
  onUpdateSettings: (partial: Partial<MatrixSettings>) => void;
  platformFilter: PlatformId | 'all';
  onChangePlatformFilter: (filter: PlatformId | 'all') => void;
  platformCounts: Record<PlatformId, number>;
  activeView: WorkspaceView;
  onChangeView: (view: WorkspaceView) => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

const SCREEN_PRESETS = [100, 250, 500, 1000, 2500, 5000, 10000];
const COLUMN_OPTIONS = [2, 3, 4, 5, 6, 8, 10];
const PAGE_SIZE_OPTIONS = [12, 24, 36, 48, 60, 100];
const PLATFORM_ORDER: PlatformId[] = [
  'youtube_shorts',
  'facebook_reels',
  'tiktok',
  'instagram_reels',
  'trends',
  'twitter_x',
];

export const ControlSidebar: React.FC<ControlSidebarProps> = ({
  settings,
  onUpdateSettings,
  platformFilter,
  onChangePlatformFilter,
  platformCounts,
  activeView,
  onChangeView,
  isOpenMobile,
  onCloseMobile,
}) => {
  const handleScreenCountInput = (rawVal: string) => {
    const parsed = parseInt(rawVal.replace(/\D/g, ''), 10);
    if (Number.isNaN(parsed)) return;
    const clamped = Math.max(MIN_SCREENS, Math.min(MAX_SCREENS, parsed));
    onUpdateSettings({ screenCount: clamped });
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0F1520] border-r border-slate-800/80 text-slate-200 overflow-y-auto">
      {/* Mobile Nav Switcher */}
      <div className="md:hidden p-4 border-b border-slate-800/80 flex items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['wall', 'Dinding'],
              ['links', 'Link'],
              ['distribution', 'Distribusi'],
              ['io', 'Ekspor'],
            ] as [WorkspaceView, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                onChangeView(id);
                onCloseMobile();
              }}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                activeView === id
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="p-2 rounded-md text-slate-400 hover:text-white hover:bg-slate-800"
          aria-label="Tutup panel"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Section 1: Screen Capacity (100 - 10,000) */}
      <div className="p-4 border-b border-slate-800/80 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold text-slate-300">Kapasitas Layar</h2>
          <span className="text-xs font-mono tabular-nums text-blue-400">
            {settings.screenCount.toLocaleString('id-ID')} layar
          </span>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="range"
            min={MIN_SCREENS}
            max={MAX_SCREENS}
            step={50}
            value={settings.screenCount}
            onChange={(e) => onUpdateSettings({ screenCount: Number(e.target.value) })}
            aria-label="Slider jumlah layar"
            className="w-full accent-blue-500 cursor-pointer"
          />
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="screen-count-input" className="text-xs text-slate-400 shrink-0">
            Manual (100–10.000):
          </label>
          <input
            id="screen-count-input"
            type="number"
            min={MIN_SCREENS}
            max={MAX_SCREENS}
            value={settings.screenCount}
            onChange={(e) => handleScreenCountInput(e.target.value)}
            className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-[#0B0F17] border border-slate-700 rounded-md text-white focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {SCREEN_PRESETS.map((preset) => {
            const active = settings.screenCount === preset;
            return (
              <button
                key={preset}
                type="button"
                onClick={() => onUpdateSettings({ screenCount: preset })}
                className={`py-1.5 px-1 text-[11px] font-mono tabular-nums rounded-md transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-600 text-white font-semibold'
                    : 'bg-slate-800/70 text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {preset >= 1000 ? `${preset / 1000}k` : preset}
              </button>
            );
          })}
        </div>
      </div>

      {/* Section 2: Grid Layout & Aspect Ratio */}
      <div className="p-4 border-b border-slate-800/80 space-y-3">
        <h2 className="text-xs font-semibold text-slate-300">Tata Letak Grid</h2>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Kolom Desktop</span>
            <span className="font-mono tabular-nums text-slate-200">{settings.columns} kolom</span>
          </div>
          <div className="grid grid-cols-7 gap-1">
            {COLUMN_OPTIONS.map((col) => (
              <button
                key={col}
                type="button"
                onClick={() => onUpdateSettings({ columns: col })}
                className={`py-1.5 text-xs font-mono tabular-nums rounded transition-colors ${
                  settings.columns === col
                    ? 'bg-blue-600 text-white font-semibold'
                    : 'bg-slate-800/70 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {col}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="block text-xs text-slate-400">Rasio Layar</span>
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-[#0B0F17] rounded-md border border-slate-800">
            {(
              [
                ['9:16', '9:16 Reels'],
                ['16:9', '16:9 Wide'],
                ['1:1', '1:1 Kotak'],
              ] as [AspectMode, string][]
            ).map(([ratio, label]) => (
              <button
                key={ratio}
                type="button"
                onClick={() => onUpdateSettings({ aspectMode: ratio })}
                className={`py-1.5 px-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                  settings.aspectMode === ratio
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Layar per Halaman</span>
            <span className="font-mono tabular-nums text-slate-200">{settings.pageSize}</span>
          </div>
          <div className="grid grid-cols-6 gap-1">
            {PAGE_SIZE_OPTIONS.map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => onUpdateSettings({ pageSize: size })}
                className={`py-1.5 text-[11px] font-mono tabular-nums rounded transition-colors ${
                  settings.pageSize === size
                    ? 'bg-blue-600 text-white font-semibold'
                    : 'bg-slate-800/70 text-slate-300 hover:bg-slate-800'
                }`}
              >
                {size}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Section 3: Playback Engine & Global Controls */}
      <div className="p-4 border-b border-slate-800/80 space-y-3">
        <h2 className="text-xs font-semibold text-slate-300">Mesin Pemutar</h2>

        <div className="grid grid-cols-1 gap-1.5">
          {(
            [
              [
                'paginated_auto',
                'Auto-Embed Halaman',
                'Muat iframe otomatis hingga batas aman',
              ],
              [
                'click_to_play',
                'Mode Hemat RAM',
                'Tampilkan pratinjau, klik untuk putar iframe',
              ],
            ] as [PlaybackStrategy, string, string][]
          ).map(([strategy, title, desc]) => {
            const active = settings.playbackStrategy === strategy;
            return (
              <button
                key={strategy}
                type="button"
                onClick={() => onUpdateSettings({ playbackStrategy: strategy })}
                className={`text-left p-2.5 rounded-md border transition-colors ${
                  active
                    ? 'bg-blue-600/15 border-blue-500/60 text-white'
                    : 'bg-[#0B0F17] border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="text-xs font-medium">{title}</div>
                <div className="text-[11px] text-slate-400 mt-0.5">{desc}</div>
              </button>
            );
          })}
        </div>

        {settings.playbackStrategy === 'paginated_auto' && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Batas Iframe Aktif</span>
              <span className="font-mono tabular-nums text-slate-200">
                maks {settings.maxActiveIframes}
              </span>
            </div>
            <input
              type="range"
              min={6}
              max={48}
              step={6}
              value={settings.maxActiveIframes}
              onChange={(e) => onUpdateSettings({ maxActiveIframes: Number(e.target.value) })}
              aria-label="Batas iframe aktif bersamaan"
              className="w-full accent-blue-500 cursor-pointer"
            />
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={() => onUpdateSettings({ globalMuted: !settings.globalMuted })}
            className={`flex items-center justify-center gap-1.5 py-2 px-2.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
              settings.globalMuted
                ? 'bg-slate-800/80 border-slate-700 text-slate-200'
                : 'bg-blue-600/20 border-blue-500/60 text-blue-300'
            }`}
          >
            {settings.globalMuted ? (
              <VolumeX className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>{settings.globalMuted ? 'Semua Mute' : 'Suara Aktif'}</span>
          </button>

          <button
            type="button"
            onClick={() => onUpdateSettings({ globalAutoplay: !settings.globalAutoplay })}
            className={`flex items-center justify-center gap-1.5 py-2 px-2.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
              settings.globalAutoplay
                ? 'bg-blue-600/20 border-blue-500/60 text-blue-300'
                : 'bg-slate-800/80 border-slate-700 text-slate-300'
            }`}
          >
            {settings.globalAutoplay ? (
              <Play className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Pause className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>{settings.globalAutoplay ? 'Autoplay On' : 'Autoplay Off'}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label htmlFor="patrol-select" className="flex items-center gap-1 text-[11px] text-slate-400 mb-1">
              <Timer className="w-3 h-3" />
              <span>Auto-Patrol</span>
            </label>
            <select
              id="patrol-select"
              value={settings.autoPatrolSeconds}
              onChange={(e) => onUpdateSettings({ autoPatrolSeconds: Number(e.target.value) })}
              className="w-full px-2 py-1.5 text-xs bg-[#0B0F17] border border-slate-700 rounded-md text-slate-200 focus:outline-none focus:border-blue-500"
            >
              <option value={0}>Mati</option>
              <option value={15}>Tiap 15 detik</option>
              <option value={30}>Tiap 30 detik</option>
              <option value={60}>Tiap 60 detik</option>
            </select>
          </div>
          <div>
            <label htmlFor="refresh-select" className="flex items-center gap-1 text-[11px] text-slate-400 mb-1">
              <RefreshCw className="w-3 h-3" />
              <span>Auto-Refresh</span>
            </label>
            <select
              id="refresh-select"
              value={settings.autoRefreshSeconds}
              onChange={(e) => onUpdateSettings({ autoRefreshSeconds: Number(e.target.value) })}
              className="w-full px-2 py-1.5 text-xs bg-[#0B0F17] border border-slate-700 rounded-md text-slate-200 focus:outline-none focus:border-blue-500"
            >
              <option value={0}>Mati</option>
              <option value={60}>Tiap 1 menit</option>
              <option value={180}>Tiap 3 menit</option>
              <option value={300}>Tiap 5 menit</option>
            </select>
          </div>
        </div>
      </div>

      {/* Section 4: Platform Filter */}
      <div className="p-4 space-y-2">
        <h2 className="text-xs font-semibold text-slate-300">Filter Platform</h2>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => onChangePlatformFilter('all')}
            className={`w-full flex items-center justify-between px-2.5 py-2 text-xs rounded-md transition-colors ${
              platformFilter === 'all'
                ? 'bg-blue-600/20 text-white font-medium'
                : 'text-slate-300 hover:bg-slate-800/70'
            }`}
          >
            <span>Semua Platform</span>
            <span className="font-mono tabular-nums text-slate-400">
              {Object.values(platformCounts)
                .reduce((sum, n) => sum + n, 0)
                .toLocaleString('id-ID')}
            </span>
          </button>

          {PLATFORM_ORDER.map((pid) => {
            const meta = PLATFORM_META[pid];
            const count = platformCounts[pid] || 0;
            const active = platformFilter === pid;
            return (
              <button
                key={pid}
                type="button"
                onClick={() => onChangePlatformFilter(pid)}
                className={`w-full flex items-center justify-between px-2.5 py-2 text-xs rounded-md transition-colors ${
                  active
                    ? 'bg-slate-800 text-white font-medium'
                    : 'text-slate-300 hover:bg-slate-800/60'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <span className={meta.badgeTextClass}>
                    <PlatformIcon platform={pid} className="w-3.5 h-3.5 shrink-0" />
                  </span>
                  <span className="truncate">{meta.label}</span>
                </span>
                <span className="font-mono tabular-nums text-slate-400 ml-2 shrink-0">
                  {count.toLocaleString('id-ID')}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block w-[280px] shrink-0 h-[calc(100vh-3.5rem)] sticky top-14">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {isOpenMobile && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[290px] max-w-[85vw] h-full shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
};
