import React from 'react';
import { Trash2 } from 'lucide-react';
import { SpinLogEntry } from '../types';
import { chiptune } from '../utils/chiptune';

interface SpinHistoryProps {
  history: SpinLogEntry[];
  onClearHistory: () => void;
}

function formatTimeSv(iso: string): string {
  try {
    const date = new Date(iso);
    return date.toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '--:--';
  }
}

export const SpinHistory: React.FC<SpinHistoryProps> = ({ history, onClearHistory }) => {
  return (
    <section id="logg" className="pixel-box bg-[#1B1F2E] p-6 sm:p-8 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-2 border-[#252A3D] pb-4">
        <div>
          <h2 className="font-pixel text-2xl font-bold text-[#F8FAFC]">
            Kvällens strafflogg
          </h2>
          <p className="text-sm text-[#94A3B8] mt-1">
            Senaste utdelade straffen från spelkvällen ({history.length}/30 registrerade lokalt).
          </p>
        </div>

        {history.length > 0 && (
          <button
            type="button"
            onClick={() => {
              chiptune.playDelete();
              onClearHistory();
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#FCA5A5] hover:text-white bg-[#11131C] border-2 border-[#363D57] hover:border-[#EF4444] transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Rensa kvällens logg
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="py-8 text-center text-sm text-[#94A3B8]">
          Inga straff snurrade ännu. Första förloraren får äran att starta kvällen!
        </div>
      ) : (
        <div className="divide-y divide-[#252A3D]">
          {history.map((entry) => (
            <div
              key={entry.id}
              className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
                  <span className="font-semibold text-[#F8FAFC]">{entry.playerName}</span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={
                      entry.isDeathPenalty
                        ? 'text-[#FCA5A5] font-bold'
                        : entry.category === 'ol'
                          ? 'text-[#FBBF24] font-semibold'
                          : 'text-[#34D399] font-semibold'
                    }
                  >
                    {entry.isDeathPenalty
                      ? 'Specialstraff'
                      : entry.category === 'ol'
                        ? 'Öl-straff'
                        : 'Spelhandikapp'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{entry.intensity}</span>
                </div>
                <p
                  className={`font-pixel text-base font-bold ${
                    entry.isDeathPenalty ? 'text-[#FCA5A5]' : 'text-[#F8FAFC]'
                  }`}
                >
                  {entry.punishmentTitle}
                </p>
              </div>
              <time
                dateTime={entry.timestamp}
                className="text-xs text-[#94A3B8] tabular-nums shrink-0"
              >
                {formatTimeSv(entry.timestamp)}
              </time>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
