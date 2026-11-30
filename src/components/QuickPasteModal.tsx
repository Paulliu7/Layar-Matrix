import React, { useMemo, useState } from 'react';
import { ClipboardPaste, Play, Plus, X } from 'lucide-react';
import { ParsedLink, PlatformId } from '../types/matrix';
import { MAX_SCREENS, MIN_SCREENS, parseBulkUrls, PLATFORM_META } from '../utils/urlParser';
import { PlatformIcon } from './PlatformIcon';

interface QuickPasteModalProps {
  isOpen: boolean;
  screenCount: number;
  onChangeScreenCount: (count: number) => void;
  onClose: () => void;
  onApplyLinks: (newLinks: ParsedLink[], replace: boolean) => void;
}

interface PlatformSlotConfig {
  id: PlatformId;
  title: string;
  placeholder: string;
}

const PLATFORM_SLOTS: PlatformSlotConfig[] = [
  {
    id: 'youtube_shorts',
    title: 'YouTube Shorts',
    placeholder: 'https://www.youtube.com/shorts/...\nhttps://youtu.be/...',
  },
  {
    id: 'facebook_reels',
    title: 'Facebook Reels',
    placeholder: 'https://www.facebook.com/reel/...\nhttps://fb.watch/...',
  },
  {
    id: 'tiktok',
    title: 'TikTok Videos',
    placeholder: 'https://www.tiktok.com/@user/video/...\nhttps://vm.tiktok.com/...',
  },
  {
    id: 'trends',
    title: 'Trends',
    placeholder: 'https://trends.google.com/trends/explore?q=AI&geo=ID\ntrend:Berita Viral',
  },
  {
    id: 'instagram_reels',
    title: 'Instagram Reels',
    placeholder: 'https://www.instagram.com/reel/...\nhttps://www.instagram.com/reels/...',
  },
  {
    id: 'twitter_x',
    title: 'Twitter / X Video',
    placeholder: 'https://x.com/user/status/...\nhttps://twitter.com/user/status/.../video/1',
  },
];

export const QuickPasteModal: React.FC<QuickPasteModalProps> = ({
  isOpen,
  screenCount,
  onChangeScreenCount,
  onClose,
  onApplyLinks,
}) => {
  const [slotTexts, setSlotTexts] = useState<Record<string, string>>({
    youtube_shorts: '',
    facebook_reels: '',
    tiktok: '',
    trends: '',
    instagram_reels: '',
    twitter_x: '',
  });
  const [mode, setMode] = useState<'per_platform' | 'mixed'>('per_platform');
  const [mixedText, setMixedText] = useState('');
  const [clipboardError, setClipboardError] = useState<string | null>(null);

  const combinedParsed = useMemo(() => {
    const raw =
      mode === 'mixed'
        ? mixedText
        : Object.values(slotTexts)
            .filter((t) => t.trim().length > 0)
            .join('\n');
    return parseBulkUrls(raw);
  }, [mode, mixedText, slotTexts]);

  if (!isOpen) return null;

  const handlePasteFromClipboard = async (targetKey: string | 'mixed') => {
    setClipboardError(null);
    try {
      const clip = await navigator.clipboard.readText();
      if (!clip.trim()) {
        setClipboardError('Clipboard kosong.');
        return;
      }
      if (targetKey === 'mixed') {
        setMixedText((prev) => (prev ? `${prev}\n${clip}` : clip));
      } else {
        setSlotTexts((prev) => ({
          ...prev,
          [targetKey]: prev[targetKey] ? `${prev[targetKey]}\n${clip}` : clip,
        }));
      }
    } catch {
      setClipboardError('Izin clipboard ditolak browser. Gunakan Ctrl+V / Cmd+V langsung di kotak teks.');
    }
  };

  const handleSubmit = (replace: boolean) => {
    if (combinedParsed.validLinks.length === 0) return;
    onApplyLinks(combinedParsed.validLinks, replace);
    setSlotTexts({
      youtube_shorts: '',
      facebook_reels: '',
      tiktok: '',
      trends: '',
      instagram_reels: '',
      twitter_x: '',
    });
    setMixedText('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Tempel Link Multi-Platform"
    >
      <div className="w-full max-w-5xl bg-[#0F1520] border border-slate-800 rounded-lg shadow-2xl flex flex-col max-h-[92vh] overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-800 bg-[#0B0F17]">
          <div>
            <h2 className="text-sm font-bold text-white">
              Tempel Link Multi-Platform
            </h2>
            <p className="text-xs text-slate-400">
              Tempel link YouTube Shorts, Reels FB, TikTok Videos, Trends, Instagram Reels, dan Twitter Video ke{' '}
              <span className="font-mono tabular-nums text-slate-200">
                {screenCount.toLocaleString('id-ID')}
              </span>{' '}
              layar.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-[#111827] border border-slate-800 rounded-md">
              <button
                type="button"
                onClick={() => setMode('per_platform')}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  mode === 'per_platform'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                6 Kolom Platform
              </button>
              <button
                type="button"
                onClick={() => setMode('mixed')}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  mode === 'mixed'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Tempel Campuran
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800"
              aria-label="Tutup modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {clipboardError && (
            <div className="px-3 py-2 text-xs text-amber-300 bg-amber-950/40 border border-amber-800/50 rounded-md">
              {clipboardError}
            </div>
          )}

          {mode === 'per_platform' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {PLATFORM_SLOTS.map((slot) => {
                const meta = PLATFORM_META[slot.id];
                const val = slotTexts[slot.id] || '';
                const count = val.trim() ? parseBulkUrls(val).validLinks.length : 0;
                return (
                  <div
                    key={slot.id}
                    className="flex flex-col p-3 rounded-lg bg-[#111827] border border-slate-800 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${meta.badgeTextClass}`}>
                        <PlatformIcon platform={slot.id} className="w-3.5 h-3.5 shrink-0" />
                        <span>{slot.title}</span>
                      </span>
                      <div className="flex items-center gap-2">
                        {count > 0 && (
                          <span className="text-[11px] font-mono tabular-nums text-slate-300">
                            {count} link
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => handlePasteFromClipboard(slot.id)}
                          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded transition-colors whitespace-nowrap"
                          title={`Tempel dari clipboard ke ${slot.title}`}
                        >
                          <ClipboardPaste className="w-3 h-3" />
                          <span>Tempel</span>
                        </button>
                      </div>
                    </div>

                    <textarea
                      rows={4}
                      value={val}
                      onChange={(e) =>
                        setSlotTexts((prev) => ({ ...prev, [slot.id]: e.target.value }))
                      }
                      placeholder={slot.placeholder}
                      className="w-full p-2.5 text-xs font-mono leading-relaxed bg-[#0B0F17] border border-slate-800 rounded text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-blue-500 resize-y"
                    />
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label htmlFor="modal-mixed-paste" className="text-xs font-medium text-slate-300">
                  Tempel semua tautan (YouTube Shorts, Reels FB, TikTok, IG Reels, Trends, Twitter Video)
                </label>
                <button
                  type="button"
                  onClick={() => handlePasteFromClipboard('mixed')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap"
                >
                  <ClipboardPaste className="w-3.5 h-3.5" />
                  <span>Tempel dari Clipboard</span>
                </button>
              </div>
              <textarea
                id="modal-mixed-paste"
                rows={10}
                value={mixedText}
                onChange={(e) => setMixedText(e.target.value)}
                placeholder={`Tempel 1 atau ribuan URL sekaligus (dipisah baris baru atau spasi)...\nhttps://www.youtube.com/shorts/...\nhttps://www.facebook.com/reel/...\nhttps://www.tiktok.com/@user/video/...\nhttps://www.instagram.com/reel/...\nhttps://trends.google.com/trends/explore?q=viral&geo=ID\nhttps://x.com/user/status/...`}
                className="w-full p-3.5 text-xs font-mono leading-relaxed bg-[#0B0F17] border border-slate-800 rounded-lg text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-blue-500"
              />
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-t border-slate-800 bg-[#0B0F17]">
          <div className="flex flex-wrap items-center gap-3">
            <div className="text-xs text-slate-400 font-mono tabular-nums">
              Siap dibuka:{' '}
              <span className="text-white font-semibold">
                {combinedParsed.validLinks.length}
              </span>{' '}
              link
              {combinedParsed.invalidLines.length > 0 && (
                <>
                  {' '}
                  ·{' '}
                  <span className="text-amber-400">
                    {combinedParsed.invalidLines.length} tidak valid
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-1.5 bg-[#111827] border border-slate-800 rounded-md px-2.5 py-1">
              <span className="text-[11px] text-slate-400 whitespace-nowrap">Jumlah Layar:</span>
              {[100, 500, 1000, 5000, 10000].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => onChangeScreenCount(preset)}
                  className={`px-1.5 py-0.5 text-[11px] font-mono tabular-nums rounded transition-colors ${
                    screenCount === preset
                      ? 'bg-blue-600 text-white font-semibold'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {preset >= 1000 ? `${preset / 1000}k` : preset}
                </button>
              ))}
              <input
                type="number"
                min={MIN_SCREENS}
                max={MAX_SCREENS}
                value={screenCount}
                onChange={(e) => {
                  const n = parseInt(e.target.value, 10);
                  if (!Number.isNaN(n)) {
                    onChangeScreenCount(Math.max(MIN_SCREENS, Math.min(MAX_SCREENS, n)));
                  }
                }}
                aria-label="Jumlah layar 100 sampai 10000"
                className="w-16 pl-1.5 py-0.5 text-xs font-mono tabular-nums bg-[#0B0F17] border border-slate-700 rounded text-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() => handleSubmit(false)}
              disabled={combinedParsed.validLinks.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-100 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:pointer-events-none rounded-md transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Pool</span>
            </button>
            <button
              type="button"
              onClick={() => handleSubmit(true)}
              disabled={combinedParsed.validLinks.length === 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:pointer-events-none rounded-md transition-colors whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Buka di {screenCount.toLocaleString('id-ID')} Layar</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
