import React from 'react';
import { ExtractedComplaint } from '../types';
import { FileCheck, Table, CheckCircle2, Sparkles, AlertCircle } from 'lucide-react';

interface StatsSummaryProps {
  records: ExtractedComplaint[];
}

export const StatsSummary: React.FC<StatsSummaryProps> = ({ records }) => {
  const totalRecords = records.length;
  const exportedCount = records.filter((r) => r.exported).length;
  const pendingCount = totalRecords - exportedCount;
  const avgConfidence =
    totalRecords > 0
      ? Math.round(
          records.reduce((acc, curr) => acc + (curr.confidenceScore || 0), 0) /
            totalRecords
        )
      : 0;

  // Unique files count
  const uniqueFilesCount = new Set(records.map((r) => r.fileName)).size;

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
      <div className="bg-[#111112] rounded-xl border border-neutral-800 p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-neutral-400">Planillas Recibidas</span>
          <div className="w-8 h-8 rounded-lg bg-neutral-900 border border-neutral-800 text-emerald-400 flex items-center justify-center">
            <FileCheck className="w-4 h-4" />
          </div>
        </div>
        <p className="text-xl font-bold text-neutral-100 mt-2">{uniqueFilesCount}</p>
        <p className="text-[11px] text-neutral-500 mt-0.5">Archivos procesados</p>
      </div>

      <div className="bg-[#111112] rounded-xl border border-neutral-800 p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-neutral-400">Registros Extraídos</span>
          <div className="w-8 h-8 rounded-lg bg-neutral-900 border border-neutral-800 text-indigo-400 flex items-center justify-center">
            <Sparkles className="w-4 h-4" />
          </div>
        </div>
        <p className="text-xl font-bold text-neutral-100 mt-2">{totalRecords}</p>
        <p className="text-[11px] text-neutral-500 mt-0.5">Quejas/reclamos detectados</p>
      </div>

      <div className="bg-[#111112] rounded-xl border border-neutral-800 p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-neutral-400">En Google Sheets</span>
          <div className="w-8 h-8 rounded-lg bg-neutral-900 border border-neutral-800 text-emerald-400 flex items-center justify-center">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        </div>
        <p className="text-xl font-bold text-emerald-400 mt-2">{exportedCount}</p>
        <p className="text-[11px] text-neutral-500 mt-0.5">
          {pendingCount > 0 ? `${pendingCount} pendientes de exportar` : '100% sincronizados'}
        </p>
      </div>

      <div className="bg-[#111112] rounded-xl border border-neutral-800 p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-neutral-400">Precisión de IA</span>
          <div className="w-8 h-8 rounded-lg bg-neutral-900 border border-neutral-800 text-amber-400 flex items-center justify-center">
            <Table className="w-4 h-4" />
          </div>
        </div>
        <p className="text-xl font-bold text-neutral-100 mt-2">{avgConfidence}%</p>
        <p className="text-[11px] text-neutral-500 mt-0.5">Confianza promedio</p>
      </div>
    </div>
  );
};
