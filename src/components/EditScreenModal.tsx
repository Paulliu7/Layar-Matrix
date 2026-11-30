import React, { useEffect, useState } from 'react';
import { ClipboardPaste, X } from 'lucide-react';
import { ScreenSlot } from '../types/matrix';
import { parseLinkUrl } from '../utils/urlParser';

interface EditScreenModalProps {
  slot: ScreenSlot | null;
  onClose: () => void;
  onSaveOverride: (screenNumber: number, url: string) => void;
  onClearOverride: (screenNumber: number) => void;
}

export const EditScreenModal: React.FC<EditScreenModalProps> = ({
  slot,
  onClose,
  onSaveOverride,
  onClearOverride,
}) => {
  const [urlInput, setUrlInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (slot) {
      setUrlInput(slot.link?.normalizedUrl || '');
      setErrorMsg(null);
    }
  }, [slot]);

  if (!slot) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseLinkUrl(urlInput);
    if (!parsed) {
      setErrorMsg('URL tidak valid. Masukkan tautan YouTube Shorts, FB Reels, TikTok, IG Reels, Trends, atau X.');
      return;
    }
    onSaveOverride(slot.screenNumber, parsed.normalizedUrl);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`Ubah URL Layar ${slot.screenNumber}`}
    >
      <div className="w-full max-w-lg bg-[#0F1520] border border-slate-800 rounded-lg shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-[#0B0F17]">
          <h2 className="text-sm font-semibold text-white font-mono tabular-nums">
            Atur URL Layar #{String(slot.screenNumber).padStart(4, '0')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800"
            aria-label="Tutup dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="single-screen-url" className="block text-xs font-medium text-slate-300">
              URL Khusus untuk Layar Ini
            </label>
            <div className="flex items-center gap-2">
              <input
                id="single-screen-url"
                type="text"
                value={urlInput}
                onChange={(e) => {
                  setUrlInput(e.target.value);
                  setErrorMsg(null);
                }}
                placeholder="https://www.tiktok.com/@user/video/..."
                className="flex-1 px-3 py-2 text-xs font-mono bg-[#0B0F17] border border-slate-700 rounded-md text-white placeholder:text-slate-600 focus:outline-none focus:border-blue-500"
                autoFocus
              />
              <button
                type="button"
                onClick={async () => {
                  try {
                    const clip = await navigator.clipboard.readText();
                    if (clip.trim()) {
                      setUrlInput(clip.trim());
                      setErrorMsg(null);
                    }
                  } catch {
                    setErrorMsg('Gunakan Ctrl+V / Cmd+V untuk menempel tautan.');
                  }
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap"
              >
                <ClipboardPaste className="w-3.5 h-3.5" />
                <span>Tempel</span>
              </button>
            </div>
            {errorMsg && <p className="text-xs text-red-400">{errorMsg}</p>}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            {slot.isOverride ? (
              <button
                type="button"
                onClick={() => {
                  onClearOverride(slot.screenNumber);
                  onClose();
                }}
                className="px-3 py-2 text-xs font-medium text-amber-300 bg-amber-950/30 hover:bg-amber-950/50 border border-amber-900/50 rounded-md transition-colors"
              >
                Kembalikan ke Pool Otomatis
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 rounded-md transition-colors"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-md transition-colors"
              >
                Simpan Layar
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
