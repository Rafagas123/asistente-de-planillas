import React, { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { ExtractedComplaint } from '../types';
import { createGoogleSheet, getSpreadsheetDetails, appendRecordsToGoogleSheet } from '../lib/googleSheets';
import {
  ExternalLink,
  Table,
  PlusCircle,
  Link,
  CheckCircle2,
  AlertCircle,
  X,
  FileSpreadsheet,
  ArrowRight,
  CheckSquare,
  Square,
  Clock,
  Check
} from 'lucide-react';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  recordsToExport: ExtractedComplaint[];
  user: User | null;
  accessToken: string | null;
  onLoginClick: () => void;
  onExportSuccess: (exportedRecords: ExtractedComplaint[], spreadsheetUrl: string, spreadsheetId: string) => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  recordsToExport,
  user,
  accessToken,
  onLoginClick,
  onExportSuccess,
}) => {
  const [mode, setMode] = useState<'create' | 'existing'>('create');
  const [sheetTitle, setSheetTitle] = useState('Control de Planillas y Quejas');
  const [existingUrlOrId, setExistingUrlOrId] = useState('');
  const [sheetTabName, setSheetTabName] = useState('Planillas Extraídas');
  const [existingTabs, setExistingTabs] = useState<string[]>([]);
  const [isVerifyingExisting, setIsVerifyingExisting] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [exportResult, setExportResult] = useState<{ url: string; count: number } | null>(null);

  // Manage individual selection inside modal to avoid duplicate exports
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (isOpen && recordsToExport.length > 0) {
      // By default select unexported/pending records to prevent duplicate exports
      const pendingIds = recordsToExport.filter((r) => !r.exported).map((r) => r.id);
      if (pendingIds.length > 0) {
        setSelectedIds(new Set(pendingIds));
      } else {
        // If all passed records were already exported, select all so user can choose
        setSelectedIds(new Set(recordsToExport.map((r) => r.id)));
      }
      setExportResult(null);
      setErrorMessage(null);
    }
  }, [isOpen, recordsToExport]);

  if (!isOpen) return null;

  const toggleSelectRecord = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const selectOnlyPending = () => {
    const pending = recordsToExport.filter((r) => !r.exported).map((r) => r.id);
    setSelectedIds(new Set(pending));
  };

  const selectAll = () => {
    setSelectedIds(new Set(recordsToExport.map((r) => r.id)));
  };

  const selectNone = () => {
    setSelectedIds(new Set());
  };

  const recordsToActuallyExport = recordsToExport.filter((r) => selectedIds.has(r.id));
  const hasAlreadyExportedSelected = recordsToActuallyExport.some((r) => r.exported);

  const handleVerifyExistingSheet = async () => {
    if (!accessToken) {
      setErrorMessage('Debes conectar tu cuenta de Google primero.');
      return;
    }
    if (!existingUrlOrId.trim()) {
      setErrorMessage('Ingresa el enlace o ID de tu hoja de Google Sheets.');
      return;
    }

    setIsVerifyingExisting(true);
    setErrorMessage(null);

    try {
      const details = await getSpreadsheetDetails(accessToken, existingUrlOrId);
      if (details.sheets && details.sheets.length > 0) {
        setExistingTabs(details.sheets);
        setSheetTabName(details.sheets[0]);
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Error al verificar la hoja de Google.');
    } finally {
      setIsVerifyingExisting(false);
    }
  };

  const handleExport = async () => {
    if (!accessToken) {
      setErrorMessage('Se requiere autenticación con Google.');
      return;
    }
    if (recordsToActuallyExport.length === 0) {
      setErrorMessage('Selecciona al menos 1 registro para exportar.');
      return;
    }

    setIsExporting(true);
    setErrorMessage(null);

    try {
      let spreadsheetId = '';
      let spreadsheetUrl = '';

      if (mode === 'create') {
        const newSheet = await createGoogleSheet(accessToken, sheetTitle.trim() || 'Control de Planillas y Quejas');
        spreadsheetId = newSheet.id;
        spreadsheetUrl = newSheet.url;
      } else {
        if (!existingUrlOrId.trim()) {
          throw new Error('Por favor ingresa la URL o ID de la hoja existente.');
        }
        const details = await getSpreadsheetDetails(accessToken, existingUrlOrId);
        spreadsheetId = details.id;
        spreadsheetUrl = details.url;
      }

      // Append only selected records
      const res = await appendRecordsToGoogleSheet(
        accessToken,
        spreadsheetId,
        recordsToActuallyExport,
        mode === 'create' ? 'Planillas Extraídas' : sheetTabName
      );

      setExportResult({ url: res.spreadsheetUrl, count: res.rowsExported });
      onExportSuccess(recordsToActuallyExport, res.spreadsheetUrl, res.spreadsheetId);
    } catch (err: any) {
      console.error('Error durante la exportación:', err);
      setErrorMessage(err.message || 'Error al exportar los datos a Google Sheets.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#111112] rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-neutral-800 relative overflow-hidden text-neutral-100 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-neutral-800 shrink-0">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-neutral-900 border border-neutral-800 text-emerald-400 flex items-center justify-center font-bold">
              <Table className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-neutral-100">
                Exportar a Google Sheets
              </h3>
              <p className="text-xs text-neutral-400">
                {recordsToActuallyExport.length} de {recordsToExport.length} registro(s) seleccionados
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-neutral-500 hover:text-neutral-200 p-1.5 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Success View */}
        {exportResult ? (
          <div className="py-8 text-center space-y-4 my-auto">
            <div className="w-16 h-16 bg-emerald-950/80 border border-emerald-800/80 text-emerald-400 rounded-full flex items-center justify-center mx-auto shadow-sm">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <div>
              <h4 className="text-lg font-bold text-neutral-100">
                ¡Exportación Completada!
              </h4>
              <p className="text-xs text-neutral-400 mt-1">
                Se agregaron exitosamente {exportResult.count} registro(s) a tu hoja de cálculo sin duplicar el resto.
              </p>
            </div>

            <div className="pt-2">
              <a
                href={exportResult.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs rounded-xl shadow-xs transition-colors space-x-2"
              >
                <span>Abrir Hoja en Google Sheets</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>

            <div className="pt-2">
              <button
                onClick={onClose}
                className="text-xs text-neutral-400 hover:text-neutral-200 font-medium underline"
              >
                Cerrar ventana
              </button>
            </div>
          </div>
        ) : (
          <div className="py-4 space-y-4 overflow-y-auto pr-1">
            {/* Auth Check */}
            {!accessToken && (
              <div className="bg-amber-950/40 border border-amber-800/60 rounded-xl p-4 text-xs text-amber-200">
                <p className="font-semibold flex items-center gap-1.5 mb-1 text-amber-300">
                  <AlertCircle className="w-4 h-4 shrink-0 text-amber-400" />
                  Conexión con Google requerida
                </p>
                <p className="mb-3 text-amber-300/80 leading-relaxed">
                  Para exportar directamente a Google Sheets debes conectar tu cuenta.
                </p>
                <button
                  onClick={onLoginClick}
                  className="w-full py-2 bg-amber-600 hover:bg-amber-500 text-white font-semibold rounded-lg text-xs transition-colors flex items-center justify-center gap-2"
                >
                  <span>Conectar Cuenta de Google</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Individual Record Selector inside Modal */}
            <div className="bg-neutral-900/90 border border-neutral-800 rounded-xl p-3 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-neutral-200">
                  Registros a incluir ({recordsToActuallyExport.length}):
                </span>
                <div className="flex items-center space-x-2 text-[11px]">
                  <button
                    onClick={selectOnlyPending}
                    className="text-emerald-400 hover:underline font-medium"
                    title="Seleccionar sólo registros que no se han exportado"
                  >
                    Sólo pendientes
                  </button>
                  <span className="text-neutral-600">•</span>
                  <button onClick={selectAll} className="text-neutral-400 hover:underline">
                    Todos
                  </button>
                  <span className="text-neutral-600">•</span>
                  <button onClick={selectNone} className="text-neutral-400 hover:underline">
                    Ninguno
                  </button>
                </div>
              </div>

              {/* Scrollable list of records */}
              <div className="max-h-36 overflow-y-auto divide-y divide-neutral-800/60 rounded-lg border border-neutral-800 bg-[#111112]">
                {recordsToExport.map((record) => {
                  const isChecked = selectedIds.has(record.id);
                  return (
                    <div
                      key={record.id}
                      onClick={() => toggleSelectRecord(record.id)}
                      className={`p-2.5 flex items-center justify-between text-xs cursor-pointer transition-colors ${
                        isChecked ? 'bg-emerald-950/20' : 'hover:bg-neutral-800/40'
                      }`}
                    >
                      <div className="flex items-center space-x-2.5 truncate mr-2">
                        {isChecked ? (
                          <CheckSquare className="w-4 h-4 text-emerald-400 shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 text-neutral-600 shrink-0" />
                        )}
                        <div className="truncate">
                          <span className="font-mono font-semibold text-neutral-200 mr-2">
                            {record.numeroReporte}
                          </span>
                          <span className="text-neutral-300">{record.nombreCliente}</span>
                          <span className="text-neutral-500 text-[11px] ml-2">({record.fecha})</span>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {record.exported ? (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-950 text-emerald-400 border border-emerald-800/80">
                            <Check className="w-3 h-3 mr-0.5" /> Ya exportado
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-950/80 text-amber-400 border border-amber-800/80">
                            <Clock className="w-3 h-3 mr-0.5" /> Pendiente
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {hasAlreadyExportedSelected && (
                <p className="text-[11px] text-amber-400/90 flex items-center gap-1.5 pt-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Atención: Algunos registros seleccionados ya fueron exportados. Se añadirán de nuevo como nuevas filas si continúas.
                  </span>
                </p>
              )}
            </div>

            {/* Mode selection tabs */}
            <div className="grid grid-cols-2 gap-2 p-1 bg-neutral-900 rounded-xl border border-neutral-800">
              <button
                onClick={() => setMode('create')}
                className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${
                  mode === 'create'
                    ? 'bg-[#161617] text-neutral-100 shadow-xs border border-neutral-800'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                <PlusCircle className="w-4 h-4 text-emerald-400" />
                Crear Nueva Hoja
              </button>

              <button
                onClick={() => setMode('existing')}
                className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5 ${
                  mode === 'existing'
                    ? 'bg-[#161617] text-neutral-100 shadow-xs border border-neutral-800'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                <Link className="w-4 h-4 text-emerald-400" />
                Usar Hoja Existente
              </button>
            </div>

            {/* Mode: Create New Sheet */}
            {mode === 'create' ? (
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-neutral-300">
                  Nombre de la nueva Hoja de Google:
                </label>
                <input
                  type="text"
                  value={sheetTitle}
                  onChange={(e) => setSheetTitle(e.target.value)}
                  placeholder="Ej. Control de Planillas y Quejas 2026"
                  className="w-full px-3 py-2 bg-neutral-900 border border-neutral-700 rounded-xl text-xs text-neutral-100 placeholder-neutral-500 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                />
                <p className="text-[11px] text-neutral-400 leading-relaxed">
                  Se creará un libro de trabajo en Google Drive con los encabezados estandarizados.
                </p>
              </div>
            ) : (
              /* Mode: Existing Sheet */
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-neutral-300 mb-1">
                    Enlace o ID de la Hoja de Google Sheets:
                  </label>
                  <div className="flex space-x-2">
                    <input
                      type="text"
                      value={existingUrlOrId}
                      onChange={(e) => setExistingUrlOrId(e.target.value)}
                      placeholder="https://docs.google.com/spreadsheets/d/1A2b3C.../edit"
                      className="flex-1 px-3 py-2 bg-neutral-900 border border-neutral-700 rounded-xl text-xs text-neutral-100 placeholder-neutral-500 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                    />
                    <button
                      onClick={handleVerifyExistingSheet}
                      disabled={isVerifyingExisting || !accessToken}
                      className="px-3 py-2 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 font-semibold text-xs rounded-xl border border-neutral-700 transition-colors"
                    >
                      {isVerifyingExisting ? 'Verificando...' : 'Verificar'}
                    </button>
                  </div>
                </div>

                {existingTabs.length > 0 && (
                  <div>
                    <label className="block text-xs font-semibold text-neutral-300 mb-1">
                      Pestaña de destino:
                    </label>
                    <select
                      value={sheetTabName}
                      onChange={(e) => setSheetTabName(e.target.value)}
                      className="w-full px-3 py-2 bg-neutral-900 border border-neutral-700 rounded-xl text-xs text-neutral-100 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                    >
                      {existingTabs.map((tab) => (
                        <option key={tab} value={tab}>
                          {tab}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            )}

            {errorMessage && (
              <div className="bg-red-950/40 border border-red-800/60 text-red-400 p-3 rounded-xl text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Export Footer Button */}
            <div className="pt-3 flex justify-end space-x-2 border-t border-neutral-800 shrink-0">
              <button
                onClick={onClose}
                className="px-4 py-2 border border-neutral-700 rounded-xl text-xs font-semibold text-neutral-300 bg-neutral-900 hover:bg-neutral-800 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleExport}
                disabled={isExporting || !accessToken || recordsToActuallyExport.length === 0}
                className="inline-flex items-center px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold text-xs rounded-xl shadow-xs transition-colors space-x-2"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>
                  {isExporting
                    ? 'Exportando...'
                    : `Confirmar Exportación (${recordsToActuallyExport.length})`}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

