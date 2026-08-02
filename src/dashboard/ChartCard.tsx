import type { ReactNode } from 'react';

export function ChartCard({
  title,
  subtitle,
  children,
  exportId,
  className = '',
  action,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  exportId?: string;
  className?: string;
  action?: ReactNode;
}) {
  return (
    <div
      id={exportId}
      data-export-chart={exportId ? 'true' : undefined}
      className={`glass-panel rounded-2xl p-4 md:p-5 animate-fade-up ${className}`}
    >
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="font-display font-semibold text-sm">{title}</h3>
          {subtitle && <p className="text-xs text-clinical-500 dark:text-clinical-400 mt-0.5">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}
