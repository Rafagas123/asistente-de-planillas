import React, { useState } from 'react';
import { ExtractedComplaint } from '../types';
import {
  Search,
  ExternalLink,
  Edit2,
  Trash2,
  CheckCircle,
  Clock,
  Sparkles,
  Download,
  CheckSquare,
  Square,
  ChevronRight,
  Save,
  X,
  FileSpreadsheet
} from 'lucide-react';

interface ExtractedDataTableProps {
  records: ExtractedComplaint[];
  onUpdateRecord: (updated: ExtractedComplaint) => void;
  onDeleteRecord: (id: string) => void;
  onOpenExportModal: (selectedRecords: ExtractedComplaint[]) => void;
  onViewDetail: (record: ExtractedComplaint) => void;
}

export const ExtractedDataTable: React.FC<ExtractedDataTableProps> = ({
  records,
  onUpdateRecord,
  onDeleteRecord,
  onOpenExportModal,
  onViewDetail,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'exported'>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<ExtractedComplaint>>({});

  // Filtering
  const filteredRecords = records.filter((r) => {
    const matchesStatus =
      statusFilter === 'all'
        ? true
        : statusFilter === 'exported'
        ? r.exported
        : !r.exported;

    const term = searchTerm.toLowerCase();
    const matchesSearch =
      r.nombreCliente.toLowerCase().includes(term) ||
      r.codigoCliente.toLowerCase().includes(term) ||
      r.numeroReporte.toLowerCase().includes(term) ||
      r.correo.toLowerCase().includes(term) ||
      r.descripcionQueja.toLowerCase().includes(term) ||
      r.fileName.toLowerCase().includes(term);

    return matchesStatus && matchesSearch;
  });

  // Select all / toggle select
  const toggleSelectAll = () => {
    if (selectedIds.length === filteredRecords.length && filteredRecords.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredRecords.map((r) => r.id));
    }
  };

  const toggleSelectRecord = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((i) => i !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  // Inline edit
  const startEditing = (record: ExtractedComplaint) => {
    setEditingId(record.id);
    setEditForm({ ...record });
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditForm({});
  };

  const saveEditing = () => {
    if (editingId && editForm) {
      const original = records.find((r) => r.id === editingId);
      if (original) {
        onUpdateRecord({ ...original, ...editForm } as ExtractedComplaint);
      }
    }
    setEditingId(null);
    setEditForm({});
  };

  // Export selected / all
  const getSelectedRecords = () => {
    return records.filter((r) => selectedIds.includes(r.id));
  };

  // Export local CSV
  const exportToLocalCSV = () => {
    const targets = selectedIds.length > 0 ? getSelectedRecords() : records;
    if (targets.length === 0) return;

    const headers = [
      'Fecha',
      'Numero de Reporte',
      'Nombre del Cliente',
      'Codigo del Cliente',
      'Correo',
      'Telefono',
      'Descripcion de la Queja',
      'Acciones Tomadas',
      'Archivo Origen',
    ];

    const csvRows = targets.map((r) =>
      [
        `"${r.fecha.replace(/"/g, '""')}"`,
        `"${r.numeroReporte.replace(/"/g, '""')}"`,
        `"${r.nombreCliente.replace(/"/g, '""')}"`,
        `"${r.codigoCliente.replace(/"/g, '""')}"`,
        `"${r.correo.replace(/"/g, '""')}"`,
        `"${r.telefono.replace(/"/g, '""')}"`,
        `"${r.descripcionQueja.replace(/"/g, '""')}"`,
        `"${r.accionesTomadas.replace(/"/g, '""')}"`,
        `"${r.fileName.replace(/"/g, '""')}"`,
      ].join(',')
    );

    const csvString = [headers.join(','), ...csvRows].join('\n');
    const blob = new Blob(['\uFEFF' + csvString], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Planillas_Extraidas_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (records.length === 0) {
    return (
      <div className="bg-[#111112] rounded-2xl border border-neutral-800 p-12 text-center shadow-md">
        <div className="w-16 h-16 rounded-2xl bg-neutral-900 border border-neutral-800 text-neutral-400 flex items-center justify-center mx-auto mb-4">
          <Sparkles className="w-8 h-8 text-emerald-400" />
        </div>
        <h3 className="text-base font-bold text-neutral-100">Aún no hay planillas cargadas</h3>
        <p className="text-xs text-neutral-400 mt-1 max-w-md mx-auto">
          Carga un archivo XLSX en el panel superior o descarga la planilla de ejemplo para ver el desglose automático de datos.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-[#111112] rounded-2xl border border-neutral-800 shadow-md overflow-hidden mb-8">
      {/* Table Controls Header */}
      <div className="p-4 sm:p-5 border-b border-neutral-800 bg-[#161617] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <h2 className="text-base font-bold text-neutral-100">
            Registros Extraídos ({filteredRecords.length})
          </h2>

          {selectedIds.length > 0 && (
            <span className="bg-emerald-950/80 text-emerald-400 border border-emerald-800/80 text-xs font-semibold px-2.5 py-0.5 rounded-full">
              {selectedIds.length} seleccionado(s)
            </span>
          )}
        </div>

        {/* Search, Filter & Bulk Actions */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Search bar */}
          <div className="relative shrink-0 w-full sm:w-64">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-neutral-500" />
            <input
              type="text"
              placeholder="Buscar por cliente, folio, correo..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-neutral-900 border border-neutral-700 rounded-lg text-xs text-neutral-200 placeholder-neutral-500 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="py-1.5 px-3 bg-neutral-900 border border-neutral-700 rounded-lg text-xs font-medium text-neutral-200 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
          >
            <option value="all">Todos los Estados</option>
            <option value="pending">Pendientes de Exportar</option>
            <option value="exported">Exportados a Sheets</option>
          </select>

          {/* CSV Download */}
          <button
            onClick={exportToLocalCSV}
            className="inline-flex items-center px-3 py-1.5 border border-neutral-700 rounded-lg text-xs font-medium text-neutral-300 bg-neutral-900 hover:bg-neutral-800 shadow-xs transition-colors"
            title="Descargar datos filtrados como archivo CSV"
          >
            <Download className="w-3.5 h-3.5 mr-1 text-neutral-400" />
            CSV Local
          </button>

          {/* Main Google Sheets Export Button */}
          {(() => {
            const pendingRecords = filteredRecords.filter((r) => !r.exported);
            const recordsToPass =
              selectedIds.length > 0
                ? getSelectedRecords()
                : pendingRecords.length > 0
                ? pendingRecords
                : filteredRecords;

            return (
              <button
                onClick={() => onOpenExportModal(recordsToPass)}
                className="inline-flex items-center px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white font-semibold text-xs rounded-lg shadow-xs transition-colors space-x-1.5"
                title={
                  selectedIds.length > 0
                    ? `Exportar los ${selectedIds.length} registros seleccionados`
                    : pendingRecords.length > 0
                    ? `Exportar los ${pendingRecords.length} registros pendientes`
                    : 'Exportar registros filtrados'
                }
              >
                <ExternalLink className="w-4 h-4" />
                <span>
                  {selectedIds.length > 0
                    ? `Exportar (${selectedIds.length}) a Sheets`
                    : pendingRecords.length > 0
                    ? `Exportar (${pendingRecords.length}) Pendientes`
                    : `Exportar (${filteredRecords.length}) a Sheets`}
                </span>
              </button>
            );
          })()}
        </div>
      </div>

      {/* Main Data Table */}
      <div className="overflow-x-auto max-w-full">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#161617] border-b border-neutral-800 text-[11px] font-bold text-neutral-400 uppercase tracking-wider">
              <th className="py-3 px-3 text-center w-10">
                <button
                  onClick={toggleSelectAll}
                  className="text-neutral-500 hover:text-emerald-400"
                >
                  {selectedIds.length === filteredRecords.length && filteredRecords.length > 0 ? (
                    <CheckSquare className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Square className="w-4 h-4" />
                  )}
                </button>
              </th>
              <th className="py-3 px-3 min-w-[100px]">Fecha</th>
              <th className="py-3 px-3 min-w-[120px]">N° Reporte</th>
              <th className="py-3 px-3 min-w-[160px]">Nombre Cliente</th>
              <th className="py-3 px-3 min-w-[110px]">Código</th>
              <th className="py-3 px-3 min-w-[160px]">Correo / Teléfono</th>
              <th className="py-3 px-3 min-w-[220px]">Descripción Queja</th>
              <th className="py-3 px-3 min-w-[220px]">Acciones Tomadas</th>
              <th className="py-3 px-3 text-center min-w-[100px]">Estado Sheets</th>
              <th className="py-3 px-3 text-right min-w-[90px]">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-800 text-xs text-neutral-300">
            {filteredRecords.map((record) => {
              const isEditing = editingId === record.id;
              const isSelected = selectedIds.includes(record.id);

              if (isEditing) {
                return (
                  <tr key={record.id} className="bg-neutral-900/90 border-b border-neutral-800">
                    <td className="p-3 text-center">
                      <Square className="w-4 h-4 text-neutral-600" />
                    </td>
                    <td className="p-2">
                      <input
                        type="text"
                        value={editForm.fecha || ''}
                        onChange={(e) => setEditForm({ ...editForm, fecha: e.target.value })}
                        className="w-full px-2 py-1 bg-neutral-950 border border-emerald-500 rounded-md text-xs text-neutral-100"
                      />
                    </td>
                    <td className="p-2">
                      <input
                        type="text"
                        value={editForm.numeroReporte || ''}
                        onChange={(e) => setEditForm({ ...editForm, numeroReporte: e.target.value })}
                        className="w-full px-2 py-1 bg-neutral-950 border border-emerald-500 rounded-md text-xs font-mono text-neutral-100"
                      />
                    </td>
                    <td className="p-2">
                      <input
                        type="text"
                        value={editForm.nombreCliente || ''}
                        onChange={(e) => setEditForm({ ...editForm, nombreCliente: e.target.value })}
                        className="w-full px-2 py-1 bg-neutral-950 border border-emerald-500 rounded-md text-xs text-neutral-100"
                      />
                    </td>
                    <td className="p-2">
                      <input
                        type="text"
                        value={editForm.codigoCliente || ''}
                        onChange={(e) => setEditForm({ ...editForm, codigoCliente: e.target.value })}
                        className="w-full px-2 py-1 bg-neutral-950 border border-emerald-500 rounded-md text-xs font-mono text-neutral-100"
                      />
                    </td>
                    <td className="p-2 space-y-1">
                      <input
                        type="text"
                        placeholder="Correo"
                        value={editForm.correo || ''}
                        onChange={(e) => setEditForm({ ...editForm, correo: e.target.value })}
                        className="w-full px-2 py-1 bg-neutral-950 border border-emerald-500 rounded-md text-xs text-neutral-100"
                      />
                      <input
                        type="text"
                        placeholder="Teléfono"
                        value={editForm.telefono || ''}
                        onChange={(e) => setEditForm({ ...editForm, telefono: e.target.value })}
                        className="w-full px-2 py-1 bg-neutral-950 border border-emerald-500 rounded-md text-xs text-neutral-100"
                      />
                    </td>
                    <td className="p-2">
                      <textarea
                        rows={2}
                        value={editForm.descripcionQueja || ''}
                        onChange={(e) => setEditForm({ ...editForm, descripcionQueja: e.target.value })}
                        className="w-full px-2 py-1 bg-neutral-950 border border-emerald-500 rounded-md text-xs text-neutral-100"
                      />
                    </td>
                    <td className="p-2">
                      <textarea
                        rows={2}
                        value={editForm.accionesTomadas || ''}
                        onChange={(e) => setEditForm({ ...editForm, accionesTomadas: e.target.value })}
                        className="w-full px-2 py-1 bg-neutral-950 border border-emerald-500 rounded-md text-xs text-neutral-100"
                      />
                    </td>
                    <td className="p-3 text-center text-neutral-500 text-[11px]">Editando...</td>
                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end space-x-1">
                        <button
                          onClick={saveEditing}
                          className="p-1 bg-emerald-600 text-white rounded-md hover:bg-emerald-500"
                          title="Guardar cambios"
                        >
                          <Save className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={cancelEditing}
                          className="p-1 bg-neutral-800 text-neutral-300 rounded-md hover:bg-neutral-700"
                          title="Cancelar"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              }

              return (
                <tr
                  key={record.id}
                  className={`hover:bg-neutral-800/50 transition-colors ${
                    isSelected ? 'bg-emerald-950/20' : ''
                  }`}
                >
                  <td className="py-3 px-3 text-center">
                    <button
                      onClick={() => toggleSelectRecord(record.id)}
                      className="text-neutral-500 hover:text-emerald-400"
                    >
                      {isSelected ? (
                        <CheckSquare className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <Square className="w-4 h-4" />
                      )}
                    </button>
                  </td>

                  {/* Fecha */}
                  <td className="py-3 px-3 font-medium whitespace-nowrap text-neutral-200">
                    {record.fecha}
                  </td>

                  {/* N° Reporte */}
                  <td className="py-3 px-3 font-mono font-semibold text-neutral-100 whitespace-nowrap">
                    {record.numeroReporte}
                  </td>

                  {/* Nombre Cliente */}
                  <td className="py-3 px-3 font-semibold text-neutral-100">
                    {record.nombreCliente}
                    <div className="text-[10px] text-neutral-500 font-normal truncate max-w-[140px]" title={record.fileName}>
                      {record.fileName}
                    </div>
                  </td>

                  {/* Código Cliente */}
                  <td className="py-3 px-3 font-mono text-neutral-400 whitespace-nowrap">
                    {record.codigoCliente}
                  </td>

                  {/* Correo y Teléfono */}
                  <td className="py-3 px-3">
                    <div className="text-neutral-200 font-medium truncate max-w-[150px]" title={record.correo}>
                      {record.correo}
                    </div>
                    <div className="text-[11px] text-neutral-400">{record.telefono}</div>
                  </td>

                  {/* Descripción Queja */}
                  <td className="py-3 px-3">
                    <p className="line-clamp-2 text-neutral-300 leading-relaxed" title={record.descripcionQueja}>
                      {record.descripcionQueja}
                    </p>
                  </td>

                  {/* Acciones Tomadas */}
                  <td className="py-3 px-3">
                    <p className="line-clamp-2 text-neutral-300 leading-relaxed" title={record.accionesTomadas}>
                      {record.accionesTomadas}
                    </p>
                  </td>

                  {/* Status Badge */}
                  <td className="py-3 px-3 text-center whitespace-nowrap">
                    {record.exported ? (
                      <a
                        href={record.spreadsheetUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center px-2.5 py-1 bg-emerald-950/80 text-emerald-400 text-[11px] font-semibold rounded-full border border-emerald-800/80 hover:bg-emerald-900 transition-colors"
                      >
                        <CheckCircle className="w-3 h-3 mr-1 text-emerald-400" />
                        Exportado
                      </a>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-1 bg-amber-950/60 text-amber-400 text-[11px] font-semibold rounded-full border border-amber-800/80">
                        <Clock className="w-3 h-3 mr-1 text-amber-400" />
                        Pendiente
                      </span>
                    )}
                  </td>

                  {/* Row Actions */}
                  <td className="py-3 px-3 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end space-x-1">
                      {/* Direct Single Record Export Button */}
                      <button
                        onClick={() => onOpenExportModal([record])}
                        className={`inline-flex items-center space-x-1 px-2 py-1 rounded-lg text-xs font-semibold transition-colors border ${
                          record.exported
                            ? 'bg-neutral-900 border-neutral-800 text-emerald-400 hover:bg-neutral-800'
                            : 'bg-emerald-950/80 border-emerald-800/80 text-emerald-400 hover:bg-emerald-900'
                        }`}
                        title={
                          record.exported
                            ? 'Re-exportar este registro a Google Sheets'
                            : 'Exportar solo este registro a Google Sheets'
                        }
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5" />
                        <span>{record.exported ? 'Re-exportar' : 'Exportar'}</span>
                      </button>

                      <button
                        onClick={() => onViewDetail(record)}
                        className="p-1.5 text-neutral-400 hover:text-emerald-400 hover:bg-neutral-800 rounded-lg transition-colors"
                        title="Ver detalle completo"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => startEditing(record)}
                        className="p-1.5 text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800 rounded-lg transition-colors"
                        title="Editar datos antes de exportar"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => onDeleteRecord(record.id)}
                        className="p-1.5 text-neutral-400 hover:text-red-400 hover:bg-neutral-800 rounded-lg transition-colors"
                        title="Eliminar registro"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
