import { AlertTriangle, CheckCircle2, Info, Sparkles, XCircle } from 'lucide-react';
import type { AIInsight } from '../types';

const severityStyle: Record<AIInsight['severity'], { icon: typeof Info; classes: string }> = {
  info: { icon: Info, classes: 'text-clinical-600 dark:text-vital-400 bg-clinical-100 dark:bg-clinical-800' },
  positive: { icon: CheckCircle2, classes: 'text-vital-600 bg-vital-500/10' },
  warning: { icon: AlertTriangle, classes: 'text-signal-amber bg-signal-amber/10' },
  critical: { icon: XCircle, classes: 'text-signal-coral bg-signal-coral/10' },
};

export function InsightPanel({ insights, title = 'AI Insight' }: { insights: AIInsight[]; title?: string }) {
  return (
    <div className="glass-panel rounded-2xl p-4 md:p-5 animate-fade-up">
      <div className="flex items-center gap-2 mb-4">
        <Sparkles size={16} className="text-vital-500" />
        <h3 className="font-display font-semibold text-sm">{title}</h3>
      </div>
      {insights.length === 0 ? (
        <p className="text-sm text-clinical-400 py-4">Belum ada insight yang dapat dibuat dari data ini.</p>
      ) : (
        <div className="space-y-2.5">
          {insights.map((insight) => {
            const style = severityStyle[insight.severity];
            const Icon = style.icon;
            return (
              <div key={insight.id} className="flex gap-3 p-3 rounded-xl bg-clinical-50/60 dark:bg-clinical-800/40">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${style.classes}`}>
                  <Icon size={15} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium">{insight.title}</p>
                  <p className="text-xs text-clinical-500 dark:text-clinical-400 mt-0.5 leading-relaxed">{insight.detail}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
