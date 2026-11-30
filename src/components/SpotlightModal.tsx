import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, RotateCw, Trash2, X } from 'lucide-react';
import { ScreenSlot } from '../types/matrix';
import { buildEmbedUrl, PLATFORM_META } from '../utils/urlParser';
import { PlatformIcon } from './PlatformIcon';

interface SpotlightModalProps {
  slot: ScreenSlot | null;
  screenCount: number;
  globalMuted: boolean;
  onClose: () => void;
  onNavigateScreen: (screenNumber: number) => void;
  onDeleteScreen: (screenNumber: number) => void;
}

export const SpotlightModal: React.FC<SpotlightModalProps> = ({
  slot,
  screenCount,
  globalMuted,
  onClose,
  onNavigateScreen,
  onDeleteScreen,
}) => {
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    if (!slot) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && slot.screenNumber > 1) {
        onNavigateScreen(slot.screenNumber - 1);
      }
      if (e.key === 'ArrowRight' && slot.screenNumber < screenCount) {
        onNavigateScreen(slot.screenNumber + 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [slot, screenCount, onClose, onNavigateScreen]);

  if (!slot || !slot.link) return null;

  const link = slot.link;
  const meta = PLATFORM_META[link.platform];
  const embedUrl = link.supportsIframe
    ? buildEmbedUrl(link, { autoplay: true, muted: globalMuted })
    : '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`Spotlight Layar ${slot.screenNumber}`}
    >
      <div className="w-full max-w-4xl bg-[#0F1520] border border-slate-800 rounded-lg overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-4 py-3 border-b border-slate-800 bg-[#0B0F17]">
          <div className="flex items-center gap-2 text-xs min-w-0">
            <span className="font-mono tabular-nums font-semibold text-white">
              Layar #{String(slot.screenNumber).padStart(4, '0')}
            </span>
            <span className="text-slate-600" aria-hidden="true">
              ·
            </span>
            <span className={`inline-flex items-center gap-1.5 font-medium ${meta.badgeTextClass}`}>
              <PlatformIcon platform={link.platform} className="w-3.5 h-3.5" />
              <span>{meta.label}</span>
            </span>
            <span className="text-slate-600 hidden sm:inline" aria-hidden="true">
              ·
            </span>
            <span className="font-mono text-slate-400 truncate hidden sm:inline max-w-sm">
              {link.normalizedUrl}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigateScreen(Math.max(1, slot.screenNumber - 1))}
              disabled={slot.screenNumber <= 1}
              className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-30"
              title="Layar sebelumnya"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigateScreen(Math.min(screenCount, slot.screenNumber + 1))}
              disabled={slot.screenNumber >= screenCount}
              className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-30"
              title="Layar berikutnya"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            {link.supportsIframe && (
              <button
                type="button"
                onClick={() => setReloadNonce((n) => n + 1)}
                className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-slate-800"
                title="Muat ulang pemutar"
              >
                <RotateCw className="w-4 h-4" />
              </button>
            )}
            <a
              href={link.normalizedUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-slate-800"
              title="Buka di tab baru"
            >
              <ExternalLink className="w-4 h-4" />
            </a>
            <button
              type="button"
              onClick={() => {
                onDeleteScreen(slot.screenNumber);
                onClose();
              }}
              className="p-1.5 rounded text-slate-300 hover:text-red-400 hover:bg-red-950/40"
              title="Hapus layar ini"
              aria-label={`Hapus layar ${slot.screenNumber}`}
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded text-slate-300 hover:text-white hover:bg-slate-800"
              aria-label="Tutup Spotlight"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Player Stage */}
        <div className="flex-1 bg-black flex items-center justify-center p-4 overflow-auto">
          {link.supportsIframe ? (
            <div className="w-full max-w-[420px] aspect-[9/16] max-h-[74vh] bg-black border border-slate-800 rounded overflow-hidden">
              <iframe
                key={`${link.id}-${reloadNonce}`}
                src={embedUrl}
                title={`Spotlight Layar ${slot.screenNumber}`}
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin"
              />
            </div>
          ) : (
            <div className="max-w-md text-center space-y-4 p-6">
              <div className={`mx-auto w-10 h-10 flex items-center justify-center ${meta.badgeTextClass}`}>
                <PlatformIcon platform={link.platform} className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-semibold text-white">{link.title}</h3>
                <p className="text-xs text-slate-400">
                  {link.iframeHint || 'Tautan ini lebih optimal dibuka langsung pada tab platform asli.'}
                </p>
              </div>
              <a
                href={link.normalizedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-md transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Buka Tautan di Tab Baru</span>
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
