import React, { useMemo, useState } from 'react';
import { Shuffle, Trash2 } from 'lucide-react';
import { DistributionMode, MatrixSettings, ParsedLink } from '../types/matrix';
import { parseLinkUrl, PLATFORM_META, resolveScreenSlot } from '../utils/urlParser';
import { PlatformIcon } from './PlatformIcon';

interface DistributionViewProps {
  settings: MatrixSettings;
  links: ParsedLink[];
  overrides: Record<number, string>;
  onUpdateSettings: (partial: Partial<MatrixSettings>) => void;
  onAssignRangeOverride: (startScreen: number, endScreen: number, url: string) => void;
  onClearOverride: (screenNumber: number) => void;
  onClearAllOverrides: () => void;
}

const MODES: { id: DistributionMode; title: string; description: string }[] = [
  {
    id: 'cycle',
    title: 'Putar Berulang (Cycle / Round-Robin)',
    description:
      'Membagi semua tautan secara merata dan berulang dari Layar #1 hingga Layar akhir (contoh: 10 link untuk 1.000 layar = 100 layar per link secara bergantian).',
  },
  {
    id: 'block',
    title: 'Blok Berurutan (Sequential Blocks)',
    description:
      'Mengelompokkan layar yang berdekatan untuk satu tautan yang sama (contoh: Layar #1–#100 untuk Link 1, Layar #101–#200 untuk Link 2).',
  },
  {
    id: 'shuffle',
    title: 'Acak Terstruktur (Deterministic Shuffle)',
    description:
      'Mengacak penyebaran tautan di seluruh 100 hingga 10.000 layar secara instan berdasarkan seed acak.',
  },
];

export const DistributionView: React.FC<DistributionViewProps> = ({
  settings,
  links,
  overrides,
  onUpdateSettings,
  onAssignRangeOverride,
  onClearOverride,
  onClearAllOverrides,
}) => {
  const [rangeStart, setRangeStart] = useState('1');
  const [rangeEnd, setRangeEnd] = useState('20');
  const [rangeUrl, setRangeUrl] = useState('');
  const [rangeMsg, setRangeMsg] = useState<string | null>(null);

  // Calculate exact per-link screen allocation across current screenCount
  const linkAllocation = useMemo(() => {
    const counts = new Map<string, number>();
    for (const l of links) counts.set(l.id, 0);

    for (let i = 0; i < settings.screenCount; i++) {
      const slot = resolveScreenSlot(
        i,
        settings.screenCount,
        links,
        settings.distributionMode,
        overrides,
        settings.shuffleSeed
      );
      if (slot.link && !slot.isOverride) {
        counts.set(slot.link.id, (counts.get(slot.link.id) || 0) + 1);
      }
    }
    return counts;
  }, [
    settings.screenCount,
    settings.distributionMode,
    settings.shuffleSeed,
    links,
    overrides,
  ]);

  const handleRangeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseLinkUrl(rangeUrl);
    if (!parsed) {
      setRangeMsg('URL tidak valid. Pastikan format tautan benar.');
      return;
    }
    const s = Math.max(1, Math.min(settings.screenCount, parseInt(rangeStart, 10) || 1));
    const end = Math.max(s, Math.min(settings.screenCount, parseInt(rangeEnd, 10) || s));
    onAssignRangeOverride(s, end, parsed.normalizedUrl);
    setRangeMsg(`Layar #${s} sampai #${end} berhasil ditetapkan ke ${parsed.platformLabel}.`);
    setRangeUrl('');
  };

  const overrideEntries = Object.entries(overrides)
    .map(([k, v]) => ({ screenNumber: Number(k), url: v }))
    .sort((a, b) => a.screenNumber - b.screenNumber);

  return (
    <div className="p-4 lg:p-8 max-w-6xl mx-auto space-y-8">
      <div className="border-b border-slate-800 pb-5">
        <h1 className="text-xl font-bold text-white tracking-tight">
          Distribusi Layar (100 – 10.000)
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Atur cara pemetaan tautan ke seluruh{' '}
          <span className="font-mono tabular-nums text-slate-200">
            {settings.screenCount.toLocaleString('id-ID')}
          </span>{' '}
          layar aktif dan tetapkan rentang layar kustom jika diperlukan.
        </p>
      </div>

      {/* Distribution Strategy Selector */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">Mode Distribusi Otomatis</h2>
          {settings.distributionMode === 'shuffle' && (
            <button
              type="button"
              onClick={() =>
                onUpdateSettings({ shuffleSeed: Math.floor(Math.random() * 1000000) + 1 })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-slate-800 hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Acak Ulang Susunan</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {MODES.map((m) => {
            const active = settings.distributionMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onUpdateSettings({ distributionMode: m.id })}
                className={`text-left p-4 rounded-lg border transition-colors ${
                  active
                    ? 'bg-blue-600/15 border-blue-500 text-white'
                    : 'bg-[#111827] border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="text-xs font-semibold mb-1.5">{m.title}</div>
                <p className="text-xs text-slate-400 leading-relaxed">{m.description}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Range Override Assigner */}
      <div className="p-5 rounded-lg bg-[#111827] border border-slate-800 space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-white">
            Penetapan Rentang Layar Khusus (Override)
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Tetapkan satu tautan spesifik ke rentang nomor layar tertentu (misal Layar #1 s/d #100).
          </p>
        </div>

        <form onSubmit={handleRangeSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-2">
            <label htmlFor="range-start" className="block text-[11px] text-slate-400 mb-1">
              Dari Layar #
            </label>
            <input
              id="range-start"
              type="number"
              min={1}
              max={settings.screenCount}
              value={rangeStart}
              onChange={(e) => setRangeStart(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-[#0B0F17] border border-slate-700 rounded-md text-white focus:outline-none focus:border-blue-500"
            />
          </div>
          <div className="md:col-span-2">
            <label htmlFor="range-end" className="block text-[11px] text-slate-400 mb-1">
              Sampai Layar #
            </label>
            <input
              id="range-end"
              type="number"
              min={1}
              max={settings.screenCount}
              value={rangeEnd}
              onChange={(e) => setRangeEnd(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-[#0B0F17] border border-slate-700 rounded-md text-white focus:outline-none focus:border-blue-500"
            />
          </div>
          <div className="md:col-span-6">
            <label htmlFor="range-url" className="block text-[11px] text-slate-400 mb-1">
              URL Target (YT Shorts / FB / TikTok / IG / Trends / X)
            </label>
            <input
              id="range-url"
              type="text"
              value={rangeUrl}
              onChange={(e) => setRangeUrl(e.target.value)}
              placeholder="https://www.youtube.com/shorts/..."
              className="w-full px-3 py-2 text-xs font-mono bg-[#0B0F17] border border-slate-700 rounded-md text-white placeholder:text-slate-600 focus:outline-none focus:border-blue-500"
            />
          </div>
          <div className="md:col-span-2 flex items-end">
            <button
              type="submit"
              className="w-full py-2 px-4 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-md transition-colors whitespace-nowrap"
            >
              Terapkan
            </button>
          </div>
        </form>

        {rangeMsg && <p className="text-xs text-blue-300">{rangeMsg}</p>}
      </div>

      {/* Allocation Breakdown Table */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-white">
          Alokasi Layar per Tautan Pool
        </h2>
        <div className="overflow-x-auto border border-slate-800 rounded-lg bg-[#111827]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] font-semibold text-slate-400 bg-[#0D131F]">
                <th className="py-2.5 px-3 w-36">Platform</th>
                <th className="py-2.5 px-3">URL</th>
                <th className="py-2.5 px-3 w-32 text-right">Jumlah Layar</th>
                <th className="py-2.5 px-3 w-28 text-right">Porsi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-xs">
              {links.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-slate-400">
                    Pool tautan kosong.
                  </td>
                </tr>
              ) : (
                links.map((link) => {
                  const meta = PLATFORM_META[link.platform];
                  const count = linkAllocation.get(link.id) || 0;
                  const pct = ((count / settings.screenCount) * 100).toFixed(1);
                  return (
                    <tr key={link.id} className="hover:bg-slate-800/30">
                      <td className="py-2.5 px-3">
                        <span className={`inline-flex items-center gap-1.5 font-medium ${meta.badgeTextClass}`}>
                          <PlatformIcon platform={link.platform} className="w-3.5 h-3.5" />
                          <span>{meta.shortLabel}</span>
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-200 truncate max-w-md">
                        {link.normalizedUrl}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-white">
                        {count.toLocaleString('id-ID')}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-400">
                        {pct}%
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Overrides List */}
      {overrideEntries.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">
              Layar Kustom Aktif ({overrideEntries.length.toLocaleString('id-ID')})
            </h2>
            <button
              type="button"
              onClick={onClearAllOverrides}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-red-400 bg-red-950/30 hover:bg-red-950/50 border border-red-900/40 rounded-md transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Hapus Semua Override</span>
            </button>
          </div>
          <div className="max-h-64 overflow-y-auto border border-slate-800 rounded-lg bg-[#111827] divide-y divide-slate-800/70">
            {overrideEntries.slice(0, 200).map((entry) => (
              <div
                key={entry.screenNumber}
                className="flex items-center justify-between gap-3 px-3 py-2 text-xs"
              >
                <span className="font-mono tabular-nums text-amber-400 shrink-0">
                  Layar #{String(entry.screenNumber).padStart(4, '0')}
                </span>
                <span className="font-mono text-slate-300 truncate flex-1">{entry.url}</span>
                <button
                  type="button"
                  onClick={() => onClearOverride(entry.screenNumber)}
                  className="text-slate-400 hover:text-red-400 px-2 py-1 rounded"
                >
                  Hapus
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
