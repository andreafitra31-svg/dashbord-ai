import type { RawSheetPreview } from '../services/excelService';
import { CheckCircle2 } from 'lucide-react';

export function DataPreviewTable({ preview }: { preview: RawSheetPreview }) {
  return (
    <div className="glass-panel rounded-2xl overflow-hidden animate-fade-up">
      <div className="px-5 py-3.5 border-b border-black/5 dark:border-white/10 flex items-center justify-between">
        <div>
          <p className="font-display font-semibold text-sm">Pratinjau Data</p>
          <p className="text-xs text-clinical-500 dark:text-clinical-400 mt-0.5">Sheet: {preview.sheetName} · {preview.headers.length} kolom terdeteksi</p>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-medium text-vital-600 dark:text-vital-400">
          <CheckCircle2 size={14} />
          Siap diproses
        </div>
      </div>
      <div className="overflow-x-auto scrollbar-thin max-h-72">
        <table className="w-full text-xs">
          <thead className="sticky top-0 bg-paper-100 dark:bg-clinical-800 z-10">
            <tr>
              {preview.headers.map((h) => (
                <th key={h} className="text-left px-4 py-2.5 font-mono font-medium text-clinical-600 dark:text-clinical-300 whitespace-nowrap">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {preview.previewRows.map((row, i) => (
              <tr key={i} className="border-t border-black/5 dark:border-white/5">
                {preview.headers.map((h) => (
                  <td key={h} className="px-4 py-2 whitespace-nowrap text-clinical-700 dark:text-clinical-200">
                    {String(row[h] ?? '—')}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
