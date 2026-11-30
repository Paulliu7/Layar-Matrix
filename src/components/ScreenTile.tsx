import React, { useState } from 'react';
import {
  ExternalLink,
  Maximize2,
  Pencil,
  Play,
  RotateCw,
  Square,
  Trash2,
} from 'lucide-react';
import { AspectMode, ScreenSlot } from '../types/matrix';
import { buildEmbedUrl, PLATFORM_META } from '../utils/urlParser';
import { PlatformIcon } from './PlatformIcon';

interface ScreenTileProps {
  slot: ScreenSlot;
  aspectMode: AspectMode;
  isIframeActive: boolean;
  isHighlighted: boolean;
  globalMuted: boolean;
  globalAutoplay: boolean;
  globalReloadNonce: number;
  onToggleIframe: (screenNumber: number) => void;
  onOpenSpotlight: (slot: ScreenSlot) => void;
  onEditScreen: (slot: ScreenSlot) => void;
  onDeleteScreen: (screenNumber: number) => void;
}

export const ScreenTile: React.FC<ScreenTileProps> = ({
  slot,
  aspectMode,
  isIframeActive,
  isHighlighted,
  globalMuted,
  globalAutoplay,
  globalReloadNonce,
  onToggleIframe,
  onOpenSpotlight,
  onEditScreen,
  onDeleteScreen,
}) => {
  const [localReload, setLocalReload] = useState(0);
  const [thumbError, setThumbError] = useState(false);

  const link = slot.link;
  const meta = link ? PLATFORM_META[link.platform] : null;
  const paddedNumber = String(slot.screenNumber).padStart(4, '0');

  const aspectClass =
    aspectMode === '9:16'
      ? 'aspect-[9/16]'
      : aspectMode === '16:9'
        ? 'aspect-video'
        : 'aspect-square';

  const embedUrl =
    link && isIframeActive && link.supportsIframe
      ? buildEmbedUrl(link, {
          autoplay: globalAutoplay,
          muted: globalMuted,
        })
      : '';

  return (
    <article
      id={`screen-tile-${slot.screenNumber}`}
      className={`flex flex-col rounded-lg bg-[#111827] border transition-colors overflow-hidden ${
        isHighlighted
          ? 'border-blue-500 ring-2 ring-blue-500/40'
          : `border-slate-800 ${meta?.borderHoverClass ?? 'hover:border-slate-700'}`
      }`}
    >
      {/* Compact Metadata Header (Zero-Pill Rule: clean unboxed text with · separators) */}
      <div className="flex items-center justify-between gap-2 px-2.5 py-2 border-b border-slate-800/80 bg-[#0D131F]">
        <div className="flex items-center gap-1.5 min-w-0 text-xs">
          <span className="font-mono tabular-nums font-semibold text-slate-200 shrink-0">
            #{paddedNumber}
          </span>
          {meta && (
            <>
              <span className="text-slate-600" aria-hidden="true">
                ·
              </span>
              <span className={`truncate font-medium ${meta.badgeTextClass}`}>
                {meta.shortLabel}
              </span>
            </>
          )}
          {slot.isOverride && (
            <>
              <span className="text-slate-600" aria-hidden="true">
                ·
              </span>
              <span className="text-amber-400 shrink-0">Kustom</span>
            </>
          )}
        </div>

        {/* Functional Icon Controls */}
        <div className="flex items-center gap-0.5 shrink-0">
          {link && link.supportsIframe && (
            <button
              type="button"
              onClick={() => onToggleIframe(slot.screenNumber)}
              title={isIframeActive ? 'Hentikan pemutar' : 'Muat pemutar'}
              aria-label={isIframeActive ? `Hentikan layar ${slot.screenNumber}` : `Putar layar ${slot.screenNumber}`}
              className={`p-1.5 rounded transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500 ${
                isIframeActive
                  ? 'text-blue-400 hover:bg-blue-500/15'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              {isIframeActive ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>
          )}
          {isIframeActive && link?.supportsIframe && (
            <button
              type="button"
              onClick={() => setLocalReload((n) => n + 1)}
              title="Muat ulang layar"
              aria-label={`Muat ulang layar ${slot.screenNumber}`}
              className="p-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onEditScreen(slot)}
            title="Ubah URL layar ini"
            aria-label={`Ubah URL layar ${slot.screenNumber}`}
            className="p-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          {link && (
            <>
              <button
                type="button"
                onClick={() => onOpenSpotlight(slot)}
                title="Perbesar layar (Spotlight)"
                aria-label={`Perbesar layar ${slot.screenNumber}`}
                className="p-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
              <a
                href={link.normalizedUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Buka di tab baru"
                aria-label={`Buka tautan layar ${slot.screenNumber} di tab baru`}
                className="p-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-blue-500"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </>
          )}
          <button
            type="button"
            onClick={() => onDeleteScreen(slot.screenNumber)}
            title="Hapus layar ini"
            aria-label={`Hapus layar ${slot.screenNumber}`}
            className="p-1.5 rounded text-slate-400 hover:text-red-400 hover:bg-red-950/40 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-red-500"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Player Viewport */}
      <div className={`relative w-full ${aspectClass} bg-[#080B11] overflow-hidden`}>
        {!link ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center">
            <p className="text-xs text-slate-400 mb-3">Layar #{paddedNumber} belum memiliki tautan</p>
            <button
              type="button"
              onClick={() => onEditScreen(slot)}
              className="px-3 py-1.5 text-xs font-medium text-white bg-slate-800 hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap"
            >
              Isi Tautan
            </button>
          </div>
        ) : isIframeActive && link.supportsIframe ? (
          <iframe
            key={`${link.id}-${localReload}-${globalReloadNonce}-${globalMuted}-${globalAutoplay}`}
            src={embedUrl}
            title={`Layar ${slot.screenNumber} - ${link.title || link.platformLabel}`}
            className="w-full h-full border-0 bg-black"
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : (
          <div className="absolute inset-0 flex flex-col justify-between p-3 bg-gradient-to-b from-slate-900/90 via-[#0C121E] to-[#080B11]">
            {/* Optional YouTube thumbnail background with graceful CSS fallback */}
            {link.thumbnailUrl && !thumbError && (
              <>
                <img
                  src={link.thumbnailUrl}
                  alt={link.title || link.platformLabel}
                  referrerPolicy="no-referrer"
                  onError={() => setThumbError(true)}
                  className="absolute inset-0 w-full h-full object-cover opacity-35"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/50 to-black/60"
                  aria-hidden="true"
                />
              </>
            )}

            <div className="relative z-10 flex items-center justify-between gap-2 text-xs">
              <span className={`flex items-center gap-1.5 font-medium ${meta?.badgeTextClass}`}>
                <PlatformIcon platform={link.platform} className="w-4 h-4 shrink-0" />
                <span className="truncate">{link.platformLabel}</span>
              </span>
              <span className="font-mono text-[11px] text-slate-400 truncate max-w-[110px]">
                {link.contentId}
              </span>
            </div>

            <div className="relative z-10 flex flex-col items-center justify-center text-center my-auto px-1">
              {link.supportsIframe ? (
                <button
                  type="button"
                  onClick={() => onToggleIframe(slot.screenNumber)}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-md shadow-sm transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Putar Layar</span>
                </button>
              ) : (
                <a
                  href={link.normalizedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-md transition-colors whitespace-nowrap"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Buka Tautan</span>
                </a>
              )}

              {link.iframeHint && (
                <p className="mt-2.5 text-[11px] leading-snug text-slate-300/90 line-clamp-3">
                  {link.iframeHint}
                </p>
              )}
            </div>

            <div className="relative z-10 space-y-0.5 pt-2 border-t border-white/10">
              <div className="text-xs font-medium text-slate-100 truncate">
                {link.author || link.title || link.platformLabel}
              </div>
              <div className="text-[11px] font-mono text-slate-400 truncate">
                {link.normalizedUrl}
              </div>
            </div>
          </div>
        )}
      </div>
    </article>
  );
};
