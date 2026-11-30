import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ClipboardPaste,
  Layers,
  Play,
  Plus,
  RotateCcw,
  RotateCw,
  Search,
  Square,
  Trash2,
} from 'lucide-react';
import { MatrixSettings, ParsedLink, PlatformId, ScreenSlot } from '../types/matrix';
import {
  MAX_SCREENS,
  MIN_SCREENS,
  parseBulkUrls,
  PLATFORM_META,
  resolveScreenSlot,
} from '../utils/urlParser';
import { PlatformIcon } from './PlatformIcon';
import { ScreenTile } from './ScreenTile';

interface ScreenWallProps {
  settings: MatrixSettings;
  links: ParsedLink[];
  overrides: Record<number, string>;
  deletedScreens: Set<number>;
  platformFilter: PlatformId | 'all';
  currentPage: number;
  onChangePage: (page: number) => void;
  activeScreens: Set<number>;
  onToggleIframe: (screenNumber: number) => void;
  onActivatePage: (screenNumbers: number[]) => void;
  onDeactivateAll: () => void;
  onDeleteScreen: (screenNumber: number) => void;
  onDeleteScreensBulk: (screenNumbers: number[]) => void;
  onRestoreDeletedScreens: () => void;
  onClearAllOpenScreens: () => void;
  globalReloadNonce: number;
  onTriggerGlobalReload: () => void;
  onOpenSpotlight: (slot: ScreenSlot) => void;
  onEditScreen: (slot: ScreenSlot) => void;
  onOpenQuickAdd: () => void;
  onQuickAddLinks: (newLinks: ParsedLink[], replace: boolean) => void;
  onChangeScreenCount: (count: number) => void;
}

const GRID_COL_CLASSES: Record<number, string> = {
  2: 'grid-cols-1 sm:grid-cols-2',
  3: 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3',
  4: 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4',
  5: 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5',
  6: 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6',
  8: 'grid-cols-2 sm:grid-cols-4 md:grid-cols-6 xl:grid-cols-8',
  10: 'grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-10',
};

export const ScreenWall: React.FC<ScreenWallProps> = ({
  settings,
  links,
  overrides,
  deletedScreens,
  platformFilter,
  currentPage,
  onChangePage,
  activeScreens,
  onToggleIframe,
  onActivatePage,
  onDeactivateAll,
  onDeleteScreen,
  onDeleteScreensBulk,
  onRestoreDeletedScreens,
  onClearAllOpenScreens,
  globalReloadNonce,
  onTriggerGlobalReload,
  onOpenSpotlight,
  onEditScreen,
  onOpenQuickAdd,
  onQuickAddLinks,
  onChangeScreenCount,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [jumpInput, setJumpInput] = useState('');
  const [highlightedScreen, setHighlightedScreen] = useState<number | null>(null);
  const [quickPasteValue, setQuickPasteValue] = useState('');
  const [autoOpenOnPaste, setAutoOpenOnPaste] = useState(true);
  const [quickPasteNotice, setQuickPasteNotice] = useState<string | null>(null);

  const quickParsed = useMemo(() => parseBulkUrls(quickPasteValue), [quickPasteValue]);

  const applyPastedText = (text: string, forceOpen: boolean) => {
    const parsed = parseBulkUrls(text);
    if (parsed.validLinks.length === 0) {
      setQuickPasteNotice('Tautan tidak dikenali. Pastikan format URL lengkap dan valid.');
      return;
    }
    if (forceOpen) {
      onQuickAddLinks(parsed.validLinks, true);
      setQuickPasteNotice(
        `${parsed.validLinks.length} tautan langsung dibuka di ${settings.screenCount.toLocaleString('id-ID')} layar.`
      );
      setQuickPasteValue('');
    }
  };

  const handleQuickPasteClipboard = async () => {
    setQuickPasteNotice(null);
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        setQuickPasteNotice('Clipboard kosong.');
        return;
      }
      if (autoOpenOnPaste) {
        const parsed = parseBulkUrls(text);
        if (parsed.validLinks.length > 0) {
          onQuickAddLinks(parsed.validLinks, true);
          setQuickPasteNotice(
            `${parsed.validLinks.length} tautan langsung dibuka di ${settings.screenCount.toLocaleString('id-ID')} layar.`
          );
          setQuickPasteValue('');
          return;
        }
      }
      setQuickPasteValue((prev) => (prev ? `${prev} ${text}` : text));
    } catch {
      setQuickPasteNotice('Gunakan Ctrl+V / Cmd+V di kolom tempel link.');
    }
  };

  const handleQuickApply = (replace: boolean) => {
    if (quickParsed.validLinks.length === 0) return;
    onQuickAddLinks(quickParsed.validLinks, replace);
    setQuickPasteNotice(
      replace
        ? `${quickParsed.validLinks.length} tautan dibuka di ${settings.screenCount.toLocaleString('id-ID')} layar.`
        : `${quickParsed.validLinks.length} tautan ditambahkan ke pool layar.`
    );
    setQuickPasteValue('');
  };

  // Compute filtered indices across 100..10,000 screens efficiently
  const matchingIndices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const numericSearch = q.startsWith('#') ? q.slice(1) : q;
    const indices: number[] = [];

    for (let i = 0; i < settings.screenCount; i++) {
      if (deletedScreens.has(i + 1)) {
        continue;
      }

      const slot = resolveScreenSlot(
        i,
        settings.screenCount,
        links,
        settings.distributionMode,
        overrides,
        settings.shuffleSeed
      );

      if (platformFilter !== 'all' && slot.link?.platform !== platformFilter) {
        continue;
      }

      if (q) {
        const screenStr = String(slot.screenNumber);
        const matchesNumber = screenStr.includes(numericSearch);
        const matchesUrl = slot.link?.normalizedUrl.toLowerCase().includes(q);
        const matchesTitle = slot.link?.title?.toLowerCase().includes(q);
        const matchesAuthor = slot.link?.author?.toLowerCase().includes(q);
        if (!matchesNumber && !matchesUrl && !matchesTitle && !matchesAuthor) {
          continue;
        }
      }

      indices.push(i);
    }

    return indices;
  }, [
    settings.screenCount,
    settings.distributionMode,
    settings.shuffleSeed,
    links,
    overrides,
    deletedScreens,
    platformFilter,
    searchQuery,
  ]);

  const totalMatching = matchingIndices.length;
  const totalPages = Math.max(1, Math.ceil(totalMatching / settings.pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startOffset = (safePage - 1) * settings.pageSize;
  const endOffset = Math.min(startOffset + settings.pageSize, totalMatching);

  const visibleSlots: ScreenSlot[] = useMemo(() => {
    const slice = matchingIndices.slice(startOffset, endOffset);
    return slice.map((idx) =>
      resolveScreenSlot(
        idx,
        settings.screenCount,
        links,
        settings.distributionMode,
        overrides,
        settings.shuffleSeed
      )
    );
  }, [
    matchingIndices,
    startOffset,
    endOffset,
    settings.screenCount,
    settings.distributionMode,
    settings.shuffleSeed,
    links,
    overrides,
  ]);

  const handleJumpToScreen = (e: React.FormEvent) => {
    e.preventDefault();
    const targetNum = parseInt(jumpInput.replace(/\D/g, ''), 10);
    if (Number.isNaN(targetNum) || targetNum < 1 || targetNum > settings.screenCount) return;

    const pos = matchingIndices.indexOf(targetNum - 1);
    if (pos === -1) return;

    const targetPage = Math.floor(pos / settings.pageSize) + 1;
    onChangePage(targetPage);
    setHighlightedScreen(targetNum);

    setTimeout(() => {
      const el = document.getElementById(`screen-tile-${targetNum}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 60);

    setTimeout(() => {
      setHighlightedScreen((prev) => (prev === targetNum ? null : prev));
    }, 2800);
  };

  const visiblePageNumbers = visibleSlots.map((s) => s.screenNumber);
  const activeInPageCount = visibleSlots.filter((s) => activeScreens.has(s.screenNumber)).length;

  return (
    <div className="flex flex-col flex-1 min-w-0">
      {/* Workspace Toolbar */}
      <div className="sticky top-14 z-20 bg-[#0B0F17]/95 backdrop-blur-sm border-b border-slate-800/80 px-4 lg:px-6 py-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Search & Jump */}
          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[260px]">
            <div className="relative flex-1 min-w-[180px] max-w-xs">
              <Search
                className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  onChangePage(1);
                }}
                placeholder="Cari layar # atau URL..."
                aria-label="Cari layar atau URL"
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#111827] border border-slate-800 rounded-md text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
              />
            </div>

            <form onSubmit={handleJumpToScreen} className="flex items-center gap-1.5">
              <input
                type="number"
                min={1}
                max={settings.screenCount}
                value={jumpInput}
                onChange={(e) => setJumpInput(e.target.value)}
                placeholder={`Loncat #1-${settings.screenCount}`}
                aria-label="Loncat ke nomor layar"
                className="w-32 px-2.5 py-1.5 text-xs font-mono tabular-nums bg-[#111827] border border-slate-800 rounded-md text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
              />
              <button
                type="submit"
                className="px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap"
              >
                Buka
              </button>
            </form>
          </div>

          {/* Bulk Page Playback Actions */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-400 font-mono tabular-nums mr-1">
              Aktif: {activeScreens.size} / maks {settings.maxActiveIframes}
            </span>

            <button
              type="button"
              onClick={() => onActivatePage(visiblePageNumbers)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-500 rounded-md transition-colors whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Putar Halaman ({visibleSlots.length})</span>
            </button>

            <button
              type="button"
              onClick={onDeactivateAll}
              disabled={activeScreens.size === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:pointer-events-none rounded-md transition-colors whitespace-nowrap"
            >
              <Square className="w-3.5 h-3.5" />
              <span>Stop Semua</span>
            </button>

            <button
              type="button"
              onClick={() => onDeleteScreensBulk(Array.from(activeScreens))}
              disabled={activeScreens.size === 0}
              title="Hapus semua layar yang sedang aktif memutar"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-300 bg-red-950/30 hover:bg-red-950/60 border border-red-900/40 disabled:opacity-40 disabled:pointer-events-none rounded-md transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Hapus Aktif ({activeScreens.size})</span>
            </button>

            <button
              type="button"
              onClick={() => onDeleteScreensBulk(visiblePageNumbers)}
              disabled={visibleSlots.length === 0}
              title="Hapus seluruh layar yang tampil di halaman ini"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-300 bg-red-950/30 hover:bg-red-950/60 border border-red-900/40 disabled:opacity-40 disabled:pointer-events-none rounded-md transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Hapus Halaman</span>
            </button>

            <button
              type="button"
              onClick={onClearAllOpenScreens}
              disabled={links.length === 0 && Object.keys(overrides).length === 0}
              title="Hapus seluruh tautan & tutup semua layar terbuka"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-300 bg-red-950/30 hover:bg-red-950/60 border border-red-900/40 disabled:opacity-40 disabled:pointer-events-none rounded-md transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Kosongkan Layar</span>
            </button>

            <button
              type="button"
              onClick={onTriggerGlobalReload}
              title="Muat ulang semua pemutar aktif"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {/* Pagination & Summary Bar (Zero-pill clean text with · separators) */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
          <div className="flex flex-wrap items-center gap-2 text-slate-400">
            <span className="font-mono tabular-nums text-slate-200">
              {totalMatching === 0
                ? '0 layar'
                : `Menampilkan ${startOffset + 1}–${endOffset} dari ${totalMatching.toLocaleString('id-ID')} layar`}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {activeInPageCount} pemutar aktif di halaman ini
            </span>
            {deletedScreens.size > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums text-amber-400">
                  {deletedScreens.size.toLocaleString('id-ID')} layar dihapus
                </span>
                <button
                  type="button"
                  onClick={onRestoreDeletedScreens}
                  className="inline-flex items-center gap-1 text-blue-400 hover:text-blue-300 underline underline-offset-2 font-medium"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Pulihkan</span>
                </button>
              </>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onChangePage(Math.max(1, safePage - 1))}
              disabled={safePage <= 1}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-200 bg-[#111827] border border-slate-800 hover:border-slate-700 disabled:opacity-40 disabled:pointer-events-none rounded-md transition-colors whitespace-nowrap"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Sebelumnya</span>
            </button>

            <span className="px-2.5 py-1 text-xs font-mono tabular-nums text-slate-300">
              Hal {safePage.toLocaleString('id-ID')} / {totalPages.toLocaleString('id-ID')}
            </span>

            <button
              type="button"
              onClick={() => onChangePage(Math.min(totalPages, safePage + 1))}
              disabled={safePage >= totalPages}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-200 bg-[#111827] border border-slate-800 hover:border-slate-700 disabled:opacity-40 disabled:pointer-events-none rounded-md transition-colors whitespace-nowrap"
            >
              <span>Berikutnya</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Inline Quick Paste Link Bar */}
      <div className="px-4 lg:px-6 pt-4">
        <div className="p-3 rounded-lg bg-[#111827] border border-slate-800 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex-1 min-w-[240px] flex items-center gap-2 bg-[#0B0F17] border border-slate-800 rounded-md px-3 py-1.5 focus-within:border-blue-500">
              <input
                type="text"
                value={quickPasteValue}
                onChange={(e) => {
                  setQuickPasteValue(e.target.value);
                  setQuickPasteNotice(null);
                }}
                onPaste={(e) => {
                  if (!autoOpenOnPaste) return;
                  const pasted = e.clipboardData.getData('text');
                  const parsed = parseBulkUrls(pasted);
                  if (parsed.validLinks.length > 0) {
                    e.preventDefault();
                    applyPastedText(pasted, true);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && quickParsed.validLinks.length > 0) {
                    e.preventDefault();
                    handleQuickApply(true);
                  }
                }}
                placeholder="Tempel link YouTube Shorts, Reels FB, TikTok, Trends, IG Reels, atau Twitter Video..."
                aria-label="Tempel link cepat"
                className="w-full text-xs font-mono bg-transparent text-slate-100 placeholder:text-slate-500 focus:outline-none"
              />
              {quickParsed.validLinks.length > 0 && (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium shrink-0 text-slate-300">
                  <span className={PLATFORM_META[quickParsed.validLinks[0].platform].badgeTextClass}>
                    <PlatformIcon
                      platform={quickParsed.validLinks[0].platform}
                      className="w-3.5 h-3.5"
                    />
                  </span>
                  <span className="font-mono tabular-nums">
                    {quickParsed.validLinks.length === 1
                      ? PLATFORM_META[quickParsed.validLinks[0].platform].shortLabel
                      : `${quickParsed.validLinks.length} link`}
                  </span>
                </span>
              )}
            </div>

            {/* Inline Screen Count Selector (100..10000) */}
            <div className="flex items-center gap-1.5 bg-[#0B0F17] border border-slate-800 rounded-md px-2 py-1">
              <label htmlFor="quick-screen-count" className="text-[11px] text-slate-400 whitespace-nowrap">
                Buka di:
              </label>
              <select
                id="quick-screen-count"
                value={[100, 250, 500, 1000, 2500, 5000, 10000].includes(settings.screenCount) ? settings.screenCount : 'custom'}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (!Number.isNaN(v)) onChangeScreenCount(v);
                }}
                aria-label="Pilih jumlah layar tujuan"
                className="text-xs font-mono tabular-nums bg-transparent text-white focus:outline-none cursor-pointer"
              >
                <option value={100} className="bg-[#0B0F17]">100 layar</option>
                <option value={250} className="bg-[#0B0F17]">250 layar</option>
                <option value={500} className="bg-[#0B0F17]">500 layar</option>
                <option value={1000} className="bg-[#0B0F17]">1.000 layar</option>
                <option value={2500} className="bg-[#0B0F17]">2.500 layar</option>
                <option value={5000} className="bg-[#0B0F17]">5.000 layar</option>
                <option value={10000} className="bg-[#0B0F17]">10.000 layar</option>
                {![100, 250, 500, 1000, 2500, 5000, 10000].includes(settings.screenCount) && (
                  <option value="custom" className="bg-[#0B0F17]">
                    {settings.screenCount.toLocaleString('id-ID')} layar
                  </option>
                )}
              </select>
              <input
                type="number"
                min={MIN_SCREENS}
                max={MAX_SCREENS}
                value={settings.screenCount}
                onChange={(e) => {
                  const n = parseInt(e.target.value, 10);
                  if (!Number.isNaN(n)) {
                    onChangeScreenCount(Math.max(MIN_SCREENS, Math.min(MAX_SCREENS, n)));
                  }
                }}
                aria-label="Jumlah layar kustom 100 sampai 10000"
                className="w-16 pl-1.5 py-0.5 text-xs font-mono tabular-nums bg-[#111827] border border-slate-700 rounded text-slate-100 focus:outline-none focus:border-blue-500"
              />
            </div>

            <button
              type="button"
              onClick={handleQuickPasteClipboard}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap"
            >
              <ClipboardPaste className="w-3.5 h-3.5" />
              <span>Tempel</span>
            </button>

            <button
              type="button"
              onClick={() => handleQuickApply(true)}
              disabled={quickParsed.validLinks.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:pointer-events-none rounded-md transition-colors whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Buka di {settings.screenCount.toLocaleString('id-ID')} Layar</span>
            </button>

            <button
              type="button"
              onClick={() => handleQuickApply(false)}
              disabled={quickParsed.validLinks.length === 0}
              className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:pointer-events-none rounded-md transition-colors whitespace-nowrap"
              title="Tambahkan ke daftar link yang sudah ada tanpa mengganti"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Pool</span>
            </button>

            <button
              type="button"
              onClick={onOpenQuickAdd}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-blue-300 bg-blue-950/40 hover:bg-blue-950/70 border border-blue-800/50 rounded-md transition-colors whitespace-nowrap"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>6 Kolom Tempel</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
            <label className="inline-flex items-center gap-2 cursor-pointer select-none text-slate-300">
              <input
                type="checkbox"
                checked={autoOpenOnPaste}
                onChange={(e) => setAutoOpenOnPaste(e.target.checked)}
                className="accent-blue-500 rounded cursor-pointer"
              />
              <span>
                Otomatis buka di <span className="font-mono tabular-nums text-white">{settings.screenCount.toLocaleString('id-ID')}</span> layar saat menempel link
              </span>
            </label>
            {quickPasteNotice ? (
              <span className="text-emerald-400 font-medium">{quickPasteNotice}</span>
            ) : (
              <span>
                YT Shorts · Reels FB · TikTok · Trends · IG Reels · Twitter Video
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Screen Grid Viewport */}
      <div className="p-4 lg:p-6 flex-1">
        {links.length === 0 && Object.keys(overrides).length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 px-4 border border-dashed border-slate-800 rounded-lg bg-[#0F1520]/50 text-center">
            <h2 className="text-base font-semibold text-white mb-2">
              Daftar Multi-Link Masih Kosong
            </h2>
            <p className="text-sm text-slate-400 max-w-md mb-5">
              Tambahkan link YouTube Shorts, Facebook Reels, TikTok, Instagram Reels, Trends, atau Twitter/X untuk mendistribusikannya ke{' '}
              <span className="font-mono tabular-nums text-slate-200">
                {settings.screenCount.toLocaleString('id-ID')}
              </span>{' '}
              layar.
            </p>
            <button
              type="button"
              onClick={onOpenQuickAdd}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-md transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Multi-Link Sekarang</span>
            </button>
          </div>
        ) : visibleSlots.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-4 border border-slate-800 rounded-lg bg-[#0F1520]/40 text-center">
            <p className="text-sm font-medium text-slate-200 mb-1">
              Tidak ada layar yang cocok dengan filter atau pencarian
            </p>
            <p className="text-xs text-slate-400">
              Coba ubah filter platform di sidebar atau kosongkan kotak pencarian.
            </p>
          </div>
        ) : (
          <div
            className={`grid gap-3 ${
              GRID_COL_CLASSES[settings.columns] || GRID_COL_CLASSES[4]
            }`}
          >
            {visibleSlots.map((slot) => (
              <ScreenTile
                key={slot.screenNumber}
                slot={slot}
                aspectMode={settings.aspectMode}
                isIframeActive={activeScreens.has(slot.screenNumber)}
                isHighlighted={highlightedScreen === slot.screenNumber}
                globalMuted={settings.globalMuted}
                globalAutoplay={settings.globalAutoplay}
                globalReloadNonce={globalReloadNonce}
                onToggleIframe={onToggleIframe}
                onOpenSpotlight={onOpenSpotlight}
                onEditScreen={onEditScreen}
                onDeleteScreen={onDeleteScreen}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
