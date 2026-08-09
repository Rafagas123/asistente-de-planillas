import React from 'react';
import { ExternalLink, History, Table, CheckCircle2, FileSpreadsheet } from 'lucide-react';

export interface ExportHistoryItem {
  id: string;
  spreadsheetId: string;
  spreadsheetUrl: string;
  exportedAt: string;
  rowCount: number;
  mode: string;
}

interface ExportHistoryProps {
  history: ExportHistoryItem[];
  onClearHistory: () => void;
}

export const ExportHistory: React.FC<ExportHistoryProps> = ({ history, onClearHistory }) => {
  if (history.length === 0) return null;

  return (
    <div className="bg-[#111112] rounded-2xl border border-neutral-800 p-6 shadow-md mb-8">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <History className="w-5 h-5 text-emerald-500" />
          <h3 className="text-base font-bold text-neutral-100">
            Historial de Exportaciones a Google Sheets ({history.length})
          </h3>
        </div>
        <button
          onClick={onClearHistory}
          className="text-xs text-neutral-400 hover:text-neutral-200 underline font-medium"
        >
          Limpiar historial
        </button>
      </div>

      <div className="divide-y divide-neutral-800/80 max-h-60 overflow-y-auto">
        {history.map((item) => (
          <div key={item.id} className="py-3 flex items-center justify-between text-xs">
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 rounded-lg bg-neutral-900 border border-neutral-800 text-emerald-400 flex items-center justify-center shrink-0">
                <FileSpreadsheet className="w-4 h-4" />
              </div>
              <div>
                <div className="font-semibold text-neutral-100 flex items-center gap-1.5">
                  <span>Google Sheet (ID: {item.spreadsheetId.substring(0, 12)}...)</span>
                  <span className="bg-emerald-950/80 text-emerald-400 border border-emerald-800/80 text-[10px] font-bold px-2 py-0.5 rounded-full">
                    {item.rowCount} filas
                  </span>
                </div>
                <div className="text-[11px] text-neutral-500 mt-0.5">
                  Exportado el {new Date(item.exportedAt).toLocaleString('es-ES', { dateStyle: 'medium', timeStyle: 'short' })}
                </div>
              </div>
            </div>

            <a
              href={item.spreadsheetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center px-3 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 font-semibold text-xs rounded-lg transition-colors space-x-1"
            >
              <span>Ver Hoja</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        ))}
      </div>
    </div>
  );
};
