import React, { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { initAuth, googleSignIn, logout, getAccessToken } from './lib/firebase';
import { ExtractedComplaint } from './types';
import { Header } from './components/Header';
import { AuthBanner } from './components/AuthBanner';
import { FileUploadArea } from './components/FileUploadArea';
import { StatsSummary } from './components/StatsSummary';
import { ExtractedDataTable } from './components/ExtractedDataTable';
import { ExportModal } from './components/ExportModal';
import { ComplaintDetailModal } from './components/ComplaintDetailModal';
import { ExportHistory, ExportHistoryItem } from './components/ExportHistory';
import { Sparkles, AlertCircle, CheckCircle2, Info } from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [needsAuth, setNeedsAuth] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [accessToken, setAccessToken] = useState<string | null>(null);

  const [records, setRecords] = useState<ExtractedComplaint[]>(() => {
    try {
      const saved = localStorage.getItem('extracted_complaints_v1');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [exportHistory, setExportHistory] = useState<ExportHistoryItem[]>(() => {
    try {
      const saved = localStorage.getItem('export_history_v1');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [isProcessing, setIsProcessing] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [recordsForExport, setRecordsForExport] = useState<ExtractedComplaint[]>([]);
  const [detailRecord, setDetailRecord] = useState<ExtractedComplaint | null>(null);
  const [isDownloadingSample, setIsDownloadingSample] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

  // Save records to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('extracted_complaints_v1', JSON.stringify(records));
    } catch (e) {
      console.error('Error guardando registros:', e);
    }
  }, [records]);

  // Save history to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('export_history_v1', JSON.stringify(exportHistory));
    } catch (e) {
      console.error('Error guardando historial:', e);
    }
  }, [exportHistory]);

  // Firebase Auth initialization
  useEffect(() => {
    const unsubscribe = initAuth(
      async (u, token) => {
        setUser(u);
        setAccessToken(token);
        setNeedsAuth(false);
      },
      () => {
        setNeedsAuth(true);
      }
    );

    return () => unsubscribe();
  }, []);

  const showToast = (type: 'success' | 'error' | 'info', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  const handleLogin = async () => {
    setIsLoggingIn(true);
    try {
      const res = await googleSignIn();
      if (res) {
        setUser(res.user);
        setAccessToken(res.accessToken);
        setNeedsAuth(false);
        showToast('success', '¡Sesión iniciada con Google exitosamente!');
      }
    } catch (err: any) {
      console.error('Login error:', err);
      showToast('error', err.message || 'No se pudo iniciar sesión con Google.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setUser(null);
    setAccessToken(null);
    setNeedsAuth(true);
    showToast('info', 'Sesión cerrada.');
  };

  // Upload and parse XLSX files via backend /api/parse-xlsx
  const handleProcessFiles = async (files: File[]) => {
    if (files.length === 0) return;

    setIsProcessing(true);
    showToast('info', `Procesando ${files.length} archivo(s) XLSX con IA...`);

    const formData = new FormData();
    files.forEach((f) => formData.append('files', f));

    try {
      const response = await fetch('/api/parse-xlsx', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error(`Error en el servidor: ${response.status}`);
      }

      const data = await response.json();
      if (data.success && Array.isArray(data.records)) {
        const newRecords: ExtractedComplaint[] = data.records;
        setRecords((prev) => [...newRecords, ...prev]);
        showToast('success', `¡Extracción completada! Se identificaron ${newRecords.length} registro(s).`);
      } else {
        throw new Error(data.error || 'No se pudieron extraer los datos.');
      }
    } catch (err: any) {
      console.error('Error procesando archivos:', err);
      showToast('error', err.message || 'Ocurrió un error al procesar las planillas.');
    } finally {
      setIsProcessing(false);
    }
  };

  // Download Sample Template
  const handleDownloadSample = async () => {
    setIsDownloadingSample(true);
    try {
      const response = await fetch('/api/sample-template');
      if (!response.ok) throw new Error('Error al descargar la plantilla');

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'Planilla_Ejemplo_Quejas.xlsx';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      showToast('success', 'Planilla de ejemplo descargada.');
    } catch (err: any) {
      showToast('error', 'Error descargando la plantilla de ejemplo.');
    } finally {
      setIsDownloadingSample(false);
    }
  };

  // Record CRUD
  const handleUpdateRecord = (updated: ExtractedComplaint) => {
    setRecords((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
    showToast('info', 'Registro actualizado.');
  };

  const handleDeleteRecord = (id: string) => {
    setRecords((prev) => prev.filter((r) => r.id !== id));
    showToast('info', 'Registro eliminado.');
  };

  // Open Export Modal
  const handleOpenExportModal = (selectedRecords: ExtractedComplaint[]) => {
    if (selectedRecords.length === 0) {
      showToast('info', 'No hay registros para exportar.');
      return;
    }
    setRecordsForExport(selectedRecords);
    setExportModalOpen(true);
  };

  // Export Success Callback
  const handleExportSuccess = (
    exportedRecords: ExtractedComplaint[],
    spreadsheetUrl: string,
    spreadsheetId: string
  ) => {
    const exportedIds = new Set(exportedRecords.map((r) => r.id));
    const now = new Date().toISOString();

    setRecords((prev) =>
      prev.map((r) =>
        exportedIds.has(r.id)
          ? {
              ...r,
              exported: true,
              exportedAt: now,
              spreadsheetId,
              spreadsheetUrl,
              status: 'exported',
            }
          : r
      )
    );

    // Add to export history
    const historyItem: ExportHistoryItem = {
      id: `hist_${Date.now()}`,
      spreadsheetId,
      spreadsheetUrl,
      exportedAt: now,
      rowCount: exportedRecords.length,
      mode: 'Google Sheets API',
    };

    setExportHistory((prev) => [historyItem, ...prev]);
    showToast('success', `¡${exportedRecords.length} registro(s) sincronizados con Google Sheets!`);
  };

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-neutral-100 flex flex-col font-sans">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 shadow-2xl">
          <div
            className={`flex items-center space-x-2 px-4 py-3 rounded-xl border text-xs font-semibold shadow-xl ${
              toast.type === 'success'
                ? 'bg-emerald-950 text-emerald-200 border-emerald-800'
                : toast.type === 'error'
                ? 'bg-red-950 text-red-200 border-red-800'
                : 'bg-neutral-900 text-neutral-200 border-neutral-700'
            }`}
          >
            {toast.type === 'success' && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
            {toast.type === 'error' && <AlertCircle className="w-4 h-4 text-red-400" />}
            {toast.type === 'info' && <Info className="w-4 h-4 text-neutral-400" />}
            <span>{toast.text}</span>
          </div>
        </div>
      )}

      {/* Main Header */}
      <Header
        user={user}
        needsAuth={needsAuth}
        onLoginClick={handleLogin}
        onLogoutClick={handleLogout}
        onDownloadSample={handleDownloadSample}
        isDownloadingSample={isDownloadingSample}
      />

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Auth Banner */}
        <AuthBanner
          user={user}
          needsAuth={needsAuth}
          onLoginClick={handleLogin}
          isLoggingIn={isLoggingIn}
        />

        {/* Upload Area */}
        <FileUploadArea
          onProcessFiles={handleProcessFiles}
          isProcessing={isProcessing}
          onDownloadSample={handleDownloadSample}
        />

        {/* Processing Indicator */}
        {isProcessing && (
          <div className="bg-[#111112] border border-neutral-800 rounded-2xl p-6 text-center my-6 animate-pulse shadow-md">
            <div className="w-10 h-10 rounded-full bg-emerald-950/80 border border-emerald-800 text-emerald-400 flex items-center justify-center mx-auto mb-2">
              <Sparkles className="w-5 h-5 animate-spin" />
            </div>
            <h4 className="text-sm font-bold text-neutral-100">Analizando Planillas con IA Gemini...</h4>
            <p className="text-xs text-neutral-400 mt-1">
              Extrayendo Fecha, Número de Reporte, Nombre, Código de Cliente, Correo, Teléfono, Queja y Acciones.
            </p>
          </div>
        )}

        {/* KPI Metrics */}
        {records.length > 0 && <StatsSummary records={records} />}

        {/* Data Table */}
        <ExtractedDataTable
          records={records}
          onUpdateRecord={handleUpdateRecord}
          onDeleteRecord={handleDeleteRecord}
          onOpenExportModal={handleOpenExportModal}
          onViewDetail={(record) => setDetailRecord(record)}
        />

        {/* Export History */}
        <ExportHistory
          history={exportHistory}
          onClearHistory={() => setExportHistory([])}
        />
      </main>

      {/* Export Modal */}
      <ExportModal
        isOpen={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        recordsToExport={recordsForExport}
        user={user}
        accessToken={accessToken}
        onLoginClick={handleLogin}
        onExportSuccess={handleExportSuccess}
      />

      {/* Detail & Edit Modal */}
      <ComplaintDetailModal
        record={detailRecord}
        onClose={() => setDetailRecord(null)}
        onSave={handleUpdateRecord}
        onExportSingle={(rec) => {
          setDetailRecord(null);
          handleOpenExportModal([rec]);
        }}
      />

      {/* Footer */}
      <footer className="border-t border-neutral-800/80 bg-[#111112] py-6 text-center text-xs text-neutral-500">
        <p>SheetSync AI • Extractor de Planillas a Google Sheets • Desarrollado con Google Gemini AI & React</p>
      </footer>
    </div>
  );
}
