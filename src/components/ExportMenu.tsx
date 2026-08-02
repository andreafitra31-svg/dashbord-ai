import { useState } from 'react';
import { ChevronDown, Download, FileImage, FileSpreadsheet, FileText, Presentation } from 'lucide-react';

export type ExportFormat = 'pdf' | 'pptx' | 'excel' | 'png' | 'jpg';

const OPTIONS: { format: ExportFormat; label: string; icon: typeof FileText }[] = [
  { format: 'pdf', label: 'Export PDF', icon: FileText },
  { format: 'pptx', label: 'Export PowerPoint', icon: Presentation },
  { format: 'excel', label: 'Export Excel', icon: FileSpreadsheet },
  { format: 'png', label: 'Export PNG', icon: FileImage },
  { format: 'jpg', label: 'Export JPG', icon: FileImage },
];

export function ExportMenu({ onExport, isExporting }: { onExport: (format: ExportFormat) => void; isExporting: ExportFormat | null }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button className="btn-primary" onClick={() => setOpen((o) => !o)}>
        <Download size={15} />
        Export
        <ChevronDown size={14} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 mt-2 w-56 glass-panel rounded-xl overflow-hidden z-50 py-1.5 animate-fade-up">
            {OPTIONS.map(({ format, label, icon: Icon }) => (
              <button
                key={format}
                disabled={!!isExporting}
                onClick={() => {
                  onExport(format);
                  setOpen(false);
                }}
                className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm hover:bg-black/5 dark:hover:bg-white/5 transition-colors disabled:opacity-40"
              >
                <Icon size={15} className="text-clinical-500" />
                {label}
                {isExporting === format && <span className="ml-auto text-[10px] font-mono text-vital-500">...</span>}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
