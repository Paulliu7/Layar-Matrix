import React, { useRef, useState } from 'react';
import { Download, Upload, RotateCcw } from 'lucide-react';
import { MatrixSettings, ParsedLink } from '../types/matrix';
import { resolveScreenSlot } from '../utils/urlParser';

interface ImportExportViewProps {
  settings: MatrixSettings;
  links: ParsedLink[];
  overrides: Record<number, string>;
  onImportWorkspace: (data: {
    settings?: Partial<MatrixSettings>;
    urls: string[];
    overrides?: Record<number, string>;
  }) => void;
  onResetDefaults: () => void;
}

export const ImportExportView: React.FC<ImportExportViewProps> = ({
  settings,
  links,
  overrides,
  onImportWorkspace,
  onResetDefaults,
}) => {
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const jsonInputRef = useRef<HTMLInputElement>(null);

  const handleExportJson = () => {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      settings,
      urls: links.map((l) => l.normalizedUrl),
      overrides,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `layarmatrix-${settings.screenCount}-layar.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Konfigurasi JSON berhasil diunduh.');
  };

  const handleExportMappedTxt = () => {
    const lines: string[] = [];
    for (let i = 0; i < settings.screenCount; i++) {
      const slot = resolveScreenSlot(
        i,
        settings.screenCount,
        links,
        settings.distributionMode,
        overrides,
        settings.shuffleSeed
      );
      lines.push(`#${slot.screenNumber}\t${slot.link?.platformLabel || 'Kosong'}\t${slot.link?.normalizedUrl || ''}`);
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `daftar-${settings.screenCount}-layar.txt`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg(`Daftar pemetaan ${settings.screenCount.toLocaleString('id-ID')} layar (.txt) berhasil diunduh.`);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed.urls)) {
          setStatusMsg('Format JSON tidak dikenali.');
          return;
        }
        onImportWorkspace({
          settings: parsed.settings,
          urls: parsed.urls,
          overrides: parsed.overrides,
        });
        setStatusMsg('Konfigurasi berhasil dimuat.');
      } catch {
        setStatusMsg('Gagal membaca file JSON.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="p-4 lg:p-8 max-w-4xl mx-auto space-y-8">
      <div className="border-b border-slate-800 pb-5">
        <h1 className="text-xl font-bold text-white tracking-tight">
          Ekspor & Impor Konfigurasi
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Simpan seluruh susunan link, jumlah layar (100–10.000), dan pengaturan ke file lokal atau pulihkan dari cadangan.
        </p>
      </div>

      {statusMsg && (
        <div className="px-4 py-3 text-xs text-blue-200 bg-blue-950/40 border border-blue-800/60 rounded-md">
          {statusMsg}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="p-5 rounded-lg bg-[#111827] border border-slate-800 space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-white">Ekspor Konfigurasi (.JSON)</h2>
            <p className="text-xs text-slate-400 mt-1">
              Menyimpan jumlah layar ({settings.screenCount.toLocaleString('id-ID')}), {links.length} link pool, mode distribusi, dan override layar.
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-md transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Unduh JSON</span>
          </button>
        </div>

        <div className="p-5 rounded-lg bg-[#111827] border border-slate-800 space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-white">Ekspor Daftar Pemetaan (.TXT)</h2>
            <p className="text-xs text-slate-400 mt-1">
              Menghasilkan daftar lengkap seluruh layar #1 sampai #{settings.screenCount.toLocaleString('id-ID')} beserta platform dan URL-nya.
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportMappedTxt}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Unduh TXT ({settings.screenCount.toLocaleString('id-ID')} Baris)</span>
          </button>
        </div>

        <div className="p-5 rounded-lg bg-[#111827] border border-slate-800 space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-white">Impor Konfigurasi (.JSON)</h2>
            <p className="text-xs text-slate-400 mt-1">
              Muat ulang file JSON yang pernah diekspor dari LayarMatrix.
            </p>
          </div>
          <input
            ref={jsonInputRef}
            type="file"
            accept=".json"
            onChange={handleImportJson}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => jsonInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Pilih File JSON</span>
          </button>
        </div>

        <div className="p-5 rounded-lg bg-[#111827] border border-slate-800 space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-white">Reset ke Awal</h2>
            <p className="text-xs text-slate-400 mt-1">
              Kembalikan jumlah layar ke 100 dan muat ulang tautan contoh awal.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onResetDefaults();
              setStatusMsg('Pengaturan dikembalikan ke bawaan (100 layar).');
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-red-300 bg-red-950/40 hover:bg-red-950/60 border border-red-900/50 rounded-md transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Bawaan</span>
          </button>
        </div>
      </div>
    </div>
  );
};
