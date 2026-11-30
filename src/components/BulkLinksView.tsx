import React, { useMemo, useRef, useState } from 'react';
import { FileUp, Plus, Trash2, ExternalLink } from 'lucide-react';
import { ParsedLink } from '../types/matrix';
import { parseBulkUrls, PLATFORM_META, STARTER_DEMO_URLS } from '../utils/urlParser';
import { PlatformIcon } from './PlatformIcon';

interface BulkLinksViewProps {
  links: ParsedLink[];
  screenCount: number;
  onAddLinks: (newLinks: ParsedLink[], replace: boolean) => void;
  onRemoveLink: (id: string) => void;
  onClearLinks: () => void;
  onBackToWall: () => void;
}

const PLATFORM_EXAMPLES: { label: string; sample: string }[] = [
  { label: '+ YouTube Shorts', sample: 'https://www.youtube.com/shorts/aqz-KE-bpKQ' },
  { label: '+ FB Reels', sample: 'https://www.facebook.com/reel/10159843210984321' },
  { label: '+ TikTok', sample: 'https://www.tiktok.com/@tiktok/video/7106594312292453675' },
  { label: '+ IG Reels', sample: 'https://www.instagram.com/reel/C0x8nB1rA1Q/' },
  { label: '+ Trends', sample: 'https://trends.google.com/trends/explore?q=Teknologi%20AI&geo=ID' },
  { label: '+ Twitter / X', sample: 'https://x.com/NASA/status/1777389389838237700' },
];

export const BulkLinksView: React.FC<BulkLinksViewProps> = ({
  links,
  screenCount,
  onAddLinks,
  onRemoveLink,
  onClearLinks,
  onBackToWall,
}) => {
  const [rawText, setRawText] = useState('');
  const [trendKeyword, setTrendKeyword] = useState('');
  const [trendGeo, setTrendGeo] = useState('ID');
  const [feedback, setFeedback] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const previewParsed = useMemo(() => parseBulkUrls(rawText), [rawText]);

  const handleApply = (replace: boolean) => {
    if (previewParsed.validLinks.length === 0) return;
    onAddLinks(previewParsed.validLinks, replace);
    setFeedback(
      `${previewParsed.validLinks.length} tautan berhasil ${
        replace ? 'menggantikan pool' : 'ditambahkan ke pool'
      } dan dipetakan ke ${screenCount.toLocaleString('id-ID')} layar.`
    );
    setRawText('');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      setRawText((prev) => (prev ? `${prev}\n${content}` : content));
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleAddTrendShortcut = (e: React.FormEvent) => {
    e.preventDefault();
    const q = trendKeyword.trim();
    if (!q) return;
    const url = `https://trends.google.com/trends/explore?q=${encodeURIComponent(q)}&geo=${encodeURIComponent(trendGeo)}`;
    setRawText((prev) => (prev ? `${prev}\n${url}` : url));
    setTrendKeyword('');
  };

  return (
    <div className="p-4 lg:p-8 max-w-6xl mx-auto space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight">
            Kelola Multi-Link Massal
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Tempel 1 hingga ribuan tautan dari YouTube Shorts, FB Reels, TikTok, Instagram Reels, Trends, dan Twitter/X untuk disebar ke{' '}
            <span className="font-mono tabular-nums text-slate-200">
              {screenCount.toLocaleString('id-ID')}
            </span>{' '}
            layar.
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToWall}
          className="px-4 py-2 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap"
        >
          Kembali ke Dinding Layar
        </button>
      </div>

      {feedback && (
        <div className="flex items-center justify-between gap-4 px-4 py-3 text-xs text-emerald-300 bg-emerald-950/40 border border-emerald-800/60 rounded-md">
          <span>{feedback}</span>
          <button
            type="button"
            onClick={onBackToWall}
            className="font-semibold text-white underline underline-offset-2 whitespace-nowrap"
          >
            Lihat Dinding Layar
          </button>
        </div>
      )}

      {/* Input Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="bulk-url-textarea" className="text-xs font-semibold text-slate-200">
              Tempel Daftar Tautan (satu per baris atau dipisah koma)
            </label>
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.csv"
                onChange={handleFileUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs text-slate-300 bg-slate-800 hover:bg-slate-700 rounded transition-colors whitespace-nowrap"
              >
                <FileUp className="w-3.5 h-3.5" />
                <span>Impor .TXT / .CSV</span>
              </button>
              <button
                type="button"
                onClick={() => setRawText(STARTER_DEMO_URLS.join('\n'))}
                className="px-2.5 py-1 text-xs text-slate-300 bg-slate-800 hover:bg-slate-700 rounded transition-colors whitespace-nowrap"
              >
                Isi Contoh 6 Platform
              </button>
            </div>
          </div>

          <textarea
            id="bulk-url-textarea"
            rows={10}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder={`https://www.youtube.com/shorts/aqz-KE-bpKQ\nhttps://www.facebook.com/reel/10159843210984321\nhttps://www.tiktok.com/@tiktok/video/7106594312292453675\nhttps://www.instagram.com/reel/C0x8nB1rA1Q/\nhttps://x.com/NASA/status/1777389389838237700\nhttps://trends.google.com/trends/explore?q=AI&geo=ID`}
            className="w-full p-3.5 text-xs font-mono leading-relaxed bg-[#111827] border border-slate-800 rounded-lg text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-blue-500"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-400 font-mono tabular-nums">
              Terdeteksi:{' '}
              <span className="text-slate-100 font-semibold">
                {previewParsed.validLinks.length}
              </span>{' '}
              tautan valid
              {previewParsed.invalidLines.length > 0 && (
                <>
                  {' '}
                  ·{' '}
                  <span className="text-amber-400">
                    {previewParsed.invalidLines.length} baris tidak valid
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleApply(false)}
                disabled={previewParsed.validLinks.length === 0}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:pointer-events-none rounded-md transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambahkan ke Pool</span>
              </button>
              <button
                type="button"
                onClick={() => handleApply(true)}
                disabled={previewParsed.validLinks.length === 0}
                className="px-4 py-2 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:pointer-events-none rounded-md transition-colors whitespace-nowrap"
              >
                Ganti Semua Pool
              </button>
            </div>
          </div>
        </div>

        {/* Helper Sidebar: Quick Examples & Trends Builder */}
        <div className="space-y-5 p-4 rounded-lg bg-[#111827] border border-slate-800">
          <div className="space-y-2.5">
            <h2 className="text-xs font-semibold text-slate-200">
              Sisipkan Format Tautan
            </h2>
            <div className="grid grid-cols-2 gap-1.5">
              {PLATFORM_EXAMPLES.map((ex) => (
                <button
                  key={ex.label}
                  type="button"
                  onClick={() =>
                    setRawText((prev) => (prev ? `${prev}\n${ex.sample}` : ex.sample))
                  }
                  className="px-2.5 py-1.5 text-left text-xs text-slate-300 bg-[#0B0F17] border border-slate-800 hover:border-slate-700 hover:text-white rounded transition-colors truncate"
                >
                  {ex.label}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleAddTrendShortcut} className="space-y-2.5 pt-4 border-t border-slate-800">
            <h2 className="text-xs font-semibold text-slate-200">
              Buat Tautan Google Trends
            </h2>
            <input
              type="text"
              value={trendKeyword}
              onChange={(e) => setTrendKeyword(e.target.value)}
              placeholder="Kata kunci topik (mis. Sepak Bola)"
              className="w-full px-3 py-1.5 text-xs bg-[#0B0F17] border border-slate-800 rounded-md text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
            />
            <div className="flex items-center gap-2">
              <select
                value={trendGeo}
                onChange={(e) => setTrendGeo(e.target.value)}
                aria-label="Wilayah Google Trends"
                className="px-2.5 py-1.5 text-xs bg-[#0B0F17] border border-slate-800 rounded-md text-slate-200 focus:outline-none focus:border-blue-500"
              >
                <option value="ID">Indonesia (ID)</option>
                <option value="US">Amerika (US)</option>
                <option value="JP">Jepang (JP)</option>
                <option value="">Global</option>
              </select>
              <button
                type="submit"
                disabled={!trendKeyword.trim()}
                className="flex-1 px-3 py-1.5 text-xs font-medium text-white bg-slate-800 hover:bg-slate-700 disabled:opacity-40 rounded-md transition-colors whitespace-nowrap"
              >
                Sisipkan Trends
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Active Link Pool Table */}
      <div className="space-y-3 pt-4 border-t border-slate-800">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-sm font-semibold text-white">
            Pool Tautan Aktif ({links.length.toLocaleString('id-ID')})
          </h2>
          {links.length > 0 && (
            <button
              type="button"
              onClick={onClearLinks}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-400 hover:text-red-300 bg-red-950/30 hover:bg-red-950/50 border border-red-900/40 rounded-md transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Kosongkan Pool</span>
            </button>
          )}
        </div>

        {links.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-400 border border-slate-800 rounded-lg bg-[#111827]/50">
            Belum ada tautan di pool. Tempel link di atas untuk mulai mengisi layar.
          </div>
        ) : (
          <div className="overflow-x-auto border border-slate-800 rounded-lg bg-[#111827]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-[11px] font-semibold text-slate-400 bg-[#0D131F]">
                  <th className="py-2.5 px-3 w-12 font-mono">#</th>
                  <th className="py-2.5 px-3 w-40">Platform</th>
                  <th className="py-2.5 px-3">Tautan</th>
                  <th className="py-2.5 px-3 w-36">Mode Embed</th>
                  <th className="py-2.5 px-3 w-24 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-xs">
                {links.map((item, idx) => {
                  const meta = PLATFORM_META[item.platform];
                  return (
                    <tr key={item.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-2.5 px-3 font-mono tabular-nums text-slate-400">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-3">
                        <span className={`inline-flex items-center gap-1.5 font-medium ${meta.badgeTextClass}`}>
                          <PlatformIcon platform={item.platform} className="w-3.5 h-3.5 shrink-0" />
                          <span>{meta.shortLabel}</span>
                        </span>
                      </td>
                      <td className="py-2.5 px-3 max-w-md">
                        <div className="font-mono text-slate-200 truncate">{item.normalizedUrl}</div>
                      </td>
                      <td className="py-2.5 px-3 text-slate-300">
                        {item.supportsIframe ? 'Embed Iframe' : 'Tab Eksternal'}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <a
                            href={item.normalizedUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 text-slate-400 hover:text-white rounded hover:bg-slate-800"
                            title="Buka URL"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                          <button
                            type="button"
                            onClick={() => onRemoveLink(item.id)}
                            className="p-1.5 text-slate-400 hover:text-red-400 rounded hover:bg-slate-800"
                            title="Hapus tautan"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
