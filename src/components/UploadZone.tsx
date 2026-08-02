import { useCallback, useRef, useState } from 'react';
import { FileSpreadsheet, UploadCloud } from 'lucide-react';

export function UploadZone({ onFileSelected, isProcessing }: { onFileSelected: (file: File) => void; isProcessing: boolean }) {
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFiles = useCallback(
    (files: FileList | null) => {
      if (!files || files.length === 0) return;
      const file = files[0];
      const validExt = /\.(xlsx|xls|csv)$/i.test(file.name);
      if (!validExt) return;
      onFileSelected(file);
    },
    [onFileSelected]
  );

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        handleFiles(e.dataTransfer.files);
      }}
      onClick={() => inputRef.current?.click()}
      className={`group relative cursor-pointer rounded-3xl border-2 border-dashed transition-all duration-200 p-10 md:p-14 text-center
        ${isDragging ? 'border-vital-500 bg-vital-500/5 scale-[1.01]' : 'border-clinical-300 dark:border-clinical-700 hover:border-vital-500/60 hover:bg-vital-500/[0.03]'}
      `}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />
      <div className="flex flex-col items-center gap-4">
        <div
          className={`w-16 h-16 rounded-2xl flex items-center justify-center transition-all ${
            isDragging ? 'bg-vital-500 text-clinical-950 animate-pulse-ring' : 'bg-clinical-100 dark:bg-clinical-800 text-clinical-500 group-hover:text-vital-500'
          }`}
        >
          {isProcessing ? <FileSpreadsheet size={26} className="animate-pulse" /> : <UploadCloud size={26} />}
        </div>
        <div>
          <p className="font-display font-semibold text-lg mb-1">
            {isProcessing ? 'Memproses file…' : 'Tarik & lepas file Excel di sini'}
          </p>
          <p className="text-sm text-clinical-500 dark:text-clinical-400">
            atau <span className="text-vital-600 dark:text-vital-400 font-medium">klik untuk memilih file</span> — .xlsx, .xls, atau .csv
          </p>
        </div>
        <div className="flex items-center gap-4 text-[11px] font-mono text-clinical-400 dark:text-clinical-500 mt-1">
          <span>Tanpa template</span>
          <span className="w-1 h-1 rounded-full bg-clinical-300 dark:bg-clinical-600" />
          <span>Diproses 100% lokal</span>
          <span className="w-1 h-1 rounded-full bg-clinical-300 dark:bg-clinical-600" />
          <span>Tidak disimpan ke server</span>
        </div>
      </div>
    </div>
  );
}
