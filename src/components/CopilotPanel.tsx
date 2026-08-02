import { useEffect, useRef, useState } from 'react';
import { Bot, Send, Sparkles, User } from 'lucide-react';
import type { ChatMessage, ChartRef, DatasetRow } from '../types';
import type { ResolvedColumns } from '../utils/statistics';
import { answerQuestion } from '../ai/copilotEngine';

const SUGGESTED_QUESTIONS = [
  'Barang apa yang paling sering digunakan?',
  'Vendor mana yang paling mahal?',
  'Berapa total biaya bulan ini?',
  'Barang apa yang mengalami kenaikan penggunaan?',
];

let msgId = 0;
function nextMsgId() {
  msgId += 1;
  return `msg-${msgId}`;
}

export function CopilotPanel({
  rows,
  cols,
  onJumpToChart,
}: {
  rows: DatasetRow[];
  cols: ResolvedColumns;
  onJumpToChart: (ref: ChartRef) => void;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: nextMsgId(),
      role: 'assistant',
      content: 'Halo! Saya AI Copilot MedInsight. Tanyakan apa saja tentang data yang sedang Anda buka — semua jawaban dihitung langsung dari file Anda, bukan jawaban umum.',
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, isThinking]);

  function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    const userMsg: ChatMessage = { id: nextMsgId(), role: 'user', content: trimmed, timestamp: new Date() };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsThinking(true);
    // Simulate local processing latency for a natural chat feel (all computation is already done client-side).
    setTimeout(() => {
      const result = answerQuestion(trimmed, rows, cols);
      const assistantMsg: ChatMessage = {
        id: nextMsgId(),
        role: 'assistant',
        content: result.content,
        timestamp: new Date(),
        table: result.table,
        chart: result.chart,
      };
      setMessages((prev) => [...prev, assistantMsg]);
      setIsThinking(false);
    }, 450);
  }

  return (
    <div className="glass-panel rounded-2xl flex flex-col h-full max-h-[calc(100vh-6rem)]">
      <div className="px-4 py-3.5 border-b border-black/5 dark:border-white/10 flex items-center gap-2">
        <div className="w-8 h-8 rounded-lg bg-vital-500 flex items-center justify-center">
          <Sparkles size={15} className="text-clinical-950" />
        </div>
        <div>
          <p className="font-display font-semibold text-sm">AI Copilot</p>
          <p className="text-[11px] text-clinical-500 dark:text-clinical-400">Menjawab dari data yang sedang dibuka</p>
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto scrollbar-thin px-4 py-4 space-y-4">
        {messages.map((m) => (
          <div key={m.id} className={`flex gap-2.5 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
            <div
              className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                m.role === 'user' ? 'bg-clinical-200 dark:bg-clinical-700' : 'bg-vital-500/15'
              }`}
            >
              {m.role === 'user' ? <User size={13} /> : <Bot size={13} className="text-vital-600 dark:text-vital-400" />}
            </div>
            <div className={`max-w-[85%] ${m.role === 'user' ? 'items-end' : ''} flex flex-col gap-2`}>
              <div
                className={`rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-clinical-950 text-paper-50 dark:bg-vital-500 dark:text-clinical-950 rounded-tr-sm'
                    : 'bg-clinical-50 dark:bg-clinical-800/70 rounded-tl-sm'
                }`}
              >
                {m.content}
              </div>
              {m.table && (
                <div className="rounded-xl overflow-hidden border border-black/5 dark:border-white/10 text-xs w-full">
                  <table className="w-full">
                    <thead className="bg-clinical-100 dark:bg-clinical-800">
                      <tr>
                        {m.table.headers.map((h) => (
                          <th key={h} className="text-left px-2.5 py-1.5 font-mono font-medium">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {m.table.rows.map((r, i) => (
                        <tr key={i} className="border-t border-black/5 dark:border-white/5">
                          {r.map((cell, j) => (
                            <td key={j} className="px-2.5 py-1.5">{cell}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {m.chart && m.chart.ref !== 'custom' && (
                <button
                  onClick={() => onJumpToChart(m.chart!.ref as ChartRef)}
                  className="text-xs font-medium text-vital-600 dark:text-vital-400 hover:underline text-left"
                >
                  Lihat grafik terkait →
                </button>
              )}
            </div>
          </div>
        ))}
        {isThinking && (
          <div className="flex gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-vital-500/15 flex items-center justify-center">
              <Bot size={13} className="text-vital-600 dark:text-vital-400" />
            </div>
            <div className="rounded-2xl rounded-tl-sm px-3.5 py-2.5 bg-clinical-50 dark:bg-clinical-800/70 flex gap-1 items-center">
              {[0, 1, 2].map((i) => (
                <span key={i} className="w-1.5 h-1.5 rounded-full bg-clinical-400 animate-pulse" style={{ animationDelay: `${i * 150}ms` }} />
              ))}
            </div>
          </div>
        )}
      </div>

      {messages.length <= 1 && (
        <div className="px-4 pb-2 flex flex-wrap gap-1.5">
          {SUGGESTED_QUESTIONS.map((q) => (
            <button
              key={q}
              onClick={() => send(q)}
              className="text-[11px] px-2.5 py-1.5 rounded-full border border-clinical-200 dark:border-clinical-700 hover:border-vital-500 hover:text-vital-600 dark:hover:text-vital-400 transition-colors"
            >
              {q}
            </button>
          ))}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="p-3 border-t border-black/5 dark:border-white/10 flex items-center gap-2"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Tanyakan sesuatu tentang data Anda…"
          className="flex-1 bg-clinical-50 dark:bg-clinical-800 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-vital-500/40 placeholder:text-clinical-400"
        />
        <button type="submit" disabled={!input.trim()} className="btn-primary !px-3 !py-2.5">
          <Send size={15} />
        </button>
      </form>
    </div>
  );
}
