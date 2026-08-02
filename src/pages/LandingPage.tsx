import { useState } from 'react';
import { Activity, ArrowRight, Clock, Sparkles } from 'lucide-react';
import { UploadZone } from '../components/UploadZone';
import { DataPreviewTable } from '../components/DataPreviewTable';
import { ErrorState } from '../components/EmptyState';
import type { RawSheetPreview } from '../services/excelService';
import { previewExcelFile } from '../services/excelService';
import type { DashboardSnapshot } from '../types';
import { formatCompactCurrency, formatDate } from '../utils/formatters';

export function LandingPage({
  onConfirm,
  history,
  onLoadHistory,
}: {
  onConfirm: (file: File) => void;
  history: DashboardSnapshot[];
  onLoadHistory: (id: string) => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<RawSheetPreview | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFileSelected(f: File) {
    setError(null);
    setFile(f);
    setIsProcessing(true);
    try {
      const p = await previewExcelFile(f);
      setPreview(p);
    } catch {
      setError('Gagal membaca file. Pastikan file berformat .xlsx, .xls, atau .csv yang valid.');
      setFile(null);
    } finally {
      setIsProcessing(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-6 py-10 md:py-16">
      <div className="text-center mb-10 animate-fade-up">
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-vital-500/10 text-vital-700 dark:text-vital-400 text-xs font-medium mb-5">
          <Sparkles size={13} />
          Dari Excel ke dashboard analitik dalam hitungan detik
        </div>
        <h1 className="font-display font-bold text-3xl md:text-4xl tracking-tight mb-3">
          Ubah spreadsheet Anda menjadi <span className="text-vital-600 dark:text-vital-400">insight yang bisa langsung ditindaklanjuti</span>
        </h1>
        <p className="text-clinical-500 dark:text-clinical-400 max-w-xl mx-auto text-sm md:text-base">
          Unggah file Excel apa pun — MedInsight AI otomatis mengenali kolom, membersihkan data, membangun dashboard,
          dan siap menjawab pertanyaan Anda. Tidak perlu template. Tidak perlu keahlian analisis data.
        </p>
      </div>

      <UploadZone onFileSelected={handleFileSelected} isProcessing={isProcessing} />

      {error && <div className="mt-6"><ErrorState message={error} onRetry={() => setError(null)} /></div>}

      {preview && file && (
        <div className="mt-6 space-y-4">
          <DataPreviewTable preview={preview} />
          <div className="flex justify-end">
            <button onClick={() => onConfirm(file)} className="btn-primary">
              Buat Dashboard Otomatis
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      )}

      {history.length > 0 && !preview && (
        <div className="mt-12">
          <div className="flex items-center gap-2 mb-3">
            <Clock size={14} className="text-clinical-400" />
            <span className="section-label">Riwayat Dashboard (sesi ini)</span>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            {history.map((h) => (
              <button
                key={h.id}
                onClick={() => onLoadHistory(h.id)}
                className="glass-panel rounded-xl p-4 text-left hover:border-vital-500/50 transition-colors"
              >
                <div className="flex items-center gap-2 mb-2">
                  <Activity size={14} className="text-vital-500" />
                  <p className="text-sm font-medium truncate">{h.fileName}</p>
                </div>
                <p className="text-xs text-clinical-500 dark:text-clinical-400">
                  {formatDate(h.createdAt)} · {formatCompactCurrency(h.kpi.totalCost)} · {h.kpi.totalTransactions} transaksi
                </p>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid sm:grid-cols-3 gap-4 mt-14 text-center">
        {[
          { title: '100% Lokal', desc: 'Data tidak pernah diunggah ke server eksternal atau disimpan permanen.' },
          { title: 'Tanpa Template', desc: 'AI mengenali struktur kolom apa pun secara otomatis.' },
          { title: 'Copilot Cerdas', desc: 'Tanya jawab natural language berbasis data Anda sendiri.' },
        ].map((f) => (
          <div key={f.title} className="p-4">
            <p className="font-display font-semibold text-sm mb-1">{f.title}</p>
            <p className="text-xs text-clinical-500 dark:text-clinical-400">{f.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
