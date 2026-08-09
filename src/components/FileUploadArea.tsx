import React, { useState, useRef } from 'react';
import { Upload, FileSpreadsheet, X, Sparkles, AlertCircle, FileCheck } from 'lucide-react';

interface FileUploadAreaProps {
  onProcessFiles: (files: File[]) => void;
  isProcessing: boolean;
  onDownloadSample: () => void;
}

export const FileUploadArea: React.FC<FileUploadAreaProps> = ({
  onProcessFiles,
  isProcessing,
  onDownloadSample,
}) => {
  const [dragActive, setDragActive] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const validateAndAddFiles = (fileList: FileList | File[]) => {
    setErrorMessage(null);
    const validFiles: File[] = [];
    let invalidCount = 0;

    Array.from(fileList).forEach((file) => {
      const ext = file.name.split('.').pop()?.toLowerCase();
      if (ext === 'xlsx' || ext === 'xls' || ext === 'csv') {
        validFiles.push(file);
      } else {
        invalidCount++;
      }
    });

    if (invalidCount > 0) {
      setErrorMessage(`${invalidCount} archivo(s) ignorados. Solo se aceptan formatos .xlsx, .xls o .csv`);
    }

    if (validFiles.length > 0) {
      // Avoid duplicate names in selection
      const updated = [...selectedFiles];
      validFiles.forEach((file) => {
        if (!updated.some((f) => f.name === file.name && f.size === file.size)) {
          updated.push(file);
        }
      });
      setSelectedFiles(updated);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      validateAndAddFiles(e.dataTransfer.files);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      validateAndAddFiles(e.target.files);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const removeFile = (index: number) => {
    setSelectedFiles(selectedFiles.filter((_, i) => i !== index));
  };

  const handleStartExtraction = () => {
    if (selectedFiles.length > 0) {
      onProcessFiles(selectedFiles);
      setSelectedFiles([]);
    }
  };

  return (
    <div className="bg-[#111112] rounded-2xl border border-neutral-800 p-6 shadow-md mb-8">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-base font-bold text-neutral-100 flex items-center gap-2">
            <Upload className="w-5 h-5 text-emerald-500" />
            Cargar Planillas XLSX
          </h2>
          <p className="text-xs text-neutral-400 mt-0.5">
            Sube uno o varios archivos Excel. Gemini AI extraerá automáticamente Fecha, Reporte, Cliente, Código, Email, Teléfono, Queja y Acciones.
          </p>
        </div>
      </div>

      {/* Drag & Drop Zone */}
      <div
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`relative border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-200 ${
          dragActive
            ? 'border-emerald-500 bg-emerald-950/20 scale-[1.005]'
            : 'border-neutral-800 hover:border-emerald-500/50 hover:bg-neutral-900/50'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".xlsx,.xls,.csv"
          onChange={handleInputChange}
          className="hidden"
        />

        <div className="mx-auto w-12 h-12 rounded-xl bg-neutral-900 border border-neutral-800 text-emerald-400 flex items-center justify-center mb-3 shadow-xs">
          <FileSpreadsheet className="w-6 h-6" />
        </div>

        <p className="text-sm font-semibold text-neutral-200">
          Arrastra y suelta aquí tus planillas XLSX o{' '}
          <span className="text-emerald-400 underline underline-offset-2 hover:text-emerald-300">busca en tu equipo</span>
        </p>
        <p className="text-xs text-neutral-500 mt-1">
          Soporta formatos .xlsx, .xls y .csv (múltiples archivos a la vez)
        </p>

        <div className="mt-4 inline-flex items-center space-x-2 text-xs text-neutral-400 bg-neutral-900 px-3 py-1 rounded-full border border-neutral-800">
          <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
          <span>Extracción con IA: Formulario individual o listas tabulares</span>
        </div>
      </div>

      {errorMessage && (
        <div className="mt-3 flex items-center space-x-2 text-xs text-amber-400 bg-amber-950/40 p-2.5 rounded-lg border border-amber-800/60">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Selected Files Queue */}
      {selectedFiles.length > 0 && (
        <div className="mt-5 border-t border-neutral-800/80 pt-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-neutral-200 flex items-center gap-1.5">
              <FileCheck className="w-4 h-4 text-emerald-400" />
              {selectedFiles.length} archivo(s) listo(s) para procesar
            </span>
            <button
              onClick={() => setSelectedFiles([])}
              className="text-xs text-neutral-400 hover:text-neutral-200 underline"
            >
              Limpiar selección
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-48 overflow-y-auto pr-1">
            {selectedFiles.map((file, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between bg-neutral-900 border border-neutral-800 rounded-lg p-2.5 text-xs text-neutral-200"
              >
                <div className="flex items-center space-x-2 truncate mr-2">
                  <FileSpreadsheet className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="truncate font-medium">{file.name}</span>
                  <span className="text-[10px] text-neutral-500 shrink-0">
                    ({(file.size / 1024).toFixed(1)} KB)
                  </span>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    removeFile(idx);
                  }}
                  className="text-neutral-500 hover:text-red-400 p-1 rounded-md transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="mt-4 flex justify-end">
            <button
              onClick={handleStartExtraction}
              disabled={isProcessing}
              className="inline-flex items-center px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white font-semibold text-xs rounded-xl shadow-xs transition-all space-x-2"
            >
              <Sparkles className="w-4 h-4" />
              <span>Analizar y Extraer Datos con IA</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
