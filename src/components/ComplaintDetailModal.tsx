import React, { useState } from 'react';
import { ExtractedComplaint } from '../types';
import { X, Calendar, Hash, User, Mail, Phone, FileText, CheckCircle2, Save, Sparkles, ExternalLink } from 'lucide-react';

interface ComplaintDetailModalProps {
  record: ExtractedComplaint | null;
  onClose: () => void;
  onSave: (updated: ExtractedComplaint) => void;
  onExportSingle: (record: ExtractedComplaint) => void;
}

export const ComplaintDetailModal: React.FC<ComplaintDetailModalProps> = ({
  record,
  onClose,
  onSave,
  onExportSingle,
}) => {
  if (!record) return null;

  const [formData, setFormData] = useState<ExtractedComplaint>({ ...record });
  const [isSaved, setIsSaved] = useState(false);

  const handleSave = () => {
    onSave(formData);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#111112] rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-neutral-800 relative overflow-hidden max-h-[90vh] flex flex-col text-neutral-100">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-neutral-800 shrink-0">
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="text-base font-bold text-neutral-100">
                Detalle del Reporte Extraído
              </h3>
              <span className="text-xs font-mono bg-neutral-900 text-emerald-400 px-2 py-0.5 rounded-md border border-neutral-800 font-semibold">
                {formData.numeroReporte}
              </span>
            </div>
            <p className="text-xs text-neutral-400 mt-0.5">
              Origen: {formData.fileName} • Confianza AI: {formData.confidenceScore}%
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-neutral-500 hover:text-neutral-200 p-1.5 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <div className="py-4 space-y-4 overflow-y-auto pr-1 flex-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Fecha */}
            <div>
              <label className="block text-xs font-semibold text-neutral-300 mb-1 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-emerald-400" />
                Fecha del Reporte
              </label>
              <input
                type="text"
                value={formData.fecha}
                onChange={(e) => setFormData({ ...formData, fecha: e.target.value })}
                className="w-full px-3 py-2 bg-neutral-900 border border-neutral-700 rounded-xl text-xs text-neutral-100 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {/* Número del Reporte */}
            <div>
              <label className="block text-xs font-semibold text-neutral-300 mb-1 flex items-center gap-1">
                <Hash className="w-3.5 h-3.5 text-emerald-400" />
                Número del Reporte / Folio
              </label>
              <input
                type="text"
                value={formData.numeroReporte}
                onChange={(e) => setFormData({ ...formData, numeroReporte: e.target.value })}
                className="w-full px-3 py-2 bg-neutral-900 border border-neutral-700 rounded-xl text-xs text-neutral-100 font-mono focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {/* Nombre del Cliente */}
            <div>
              <label className="block text-xs font-semibold text-neutral-300 mb-1 flex items-center gap-1">
                <User className="w-3.5 h-3.5 text-emerald-400" />
                Nombre del Cliente
              </label>
              <input
                type="text"
                value={formData.nombreCliente}
                onChange={(e) => setFormData({ ...formData, nombreCliente: e.target.value })}
                className="w-full px-3 py-2 bg-neutral-900 border border-neutral-700 rounded-xl text-xs text-neutral-100 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {/* Código del Cliente */}
            <div>
              <label className="block text-xs font-semibold text-neutral-300 mb-1 flex items-center gap-1">
                <Hash className="w-3.5 h-3.5 text-emerald-400" />
                Código o ID del Cliente
              </label>
              <input
                type="text"
                value={formData.codigoCliente}
                onChange={(e) => setFormData({ ...formData, codigoCliente: e.target.value })}
                className="w-full px-3 py-2 bg-neutral-900 border border-neutral-700 rounded-xl text-xs text-neutral-100 font-mono focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {/* Correo */}
            <div>
              <label className="block text-xs font-semibold text-neutral-300 mb-1 flex items-center gap-1">
                <Mail className="w-3.5 h-3.5 text-emerald-400" />
                Correo Electrónico
              </label>
              <input
                type="text"
                value={formData.correo}
                onChange={(e) => setFormData({ ...formData, correo: e.target.value })}
                className="w-full px-3 py-2 bg-neutral-900 border border-neutral-700 rounded-xl text-xs text-neutral-100 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            {/* Teléfono */}
            <div>
              <label className="block text-xs font-semibold text-neutral-300 mb-1 flex items-center gap-1">
                <Phone className="w-3.5 h-3.5 text-emerald-400" />
                Teléfono de Contacto
              </label>
              <input
                type="text"
                value={formData.telefono}
                onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
                className="w-full px-3 py-2 bg-neutral-900 border border-neutral-700 rounded-xl text-xs text-neutral-100 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          {/* Descripción de la Queja */}
          <div>
            <label className="block text-xs font-semibold text-neutral-300 mb-1 flex items-center gap-1">
              <FileText className="w-3.5 h-3.5 text-emerald-400" />
              Descripción de la Queja
            </label>
            <textarea
              rows={3}
              value={formData.descripcionQueja}
              onChange={(e) => setFormData({ ...formData, descripcionQueja: e.target.value })}
              className="w-full px-3 py-2 bg-neutral-900 border border-neutral-700 rounded-xl text-xs text-neutral-100 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 leading-relaxed"
            />
          </div>

          {/* Acciones Tomadas */}
          <div>
            <label className="block text-xs font-semibold text-neutral-300 mb-1 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              Acciones Tomadas / Solución
            </label>
            <textarea
              rows={3}
              value={formData.accionesTomadas}
              onChange={(e) => setFormData({ ...formData, accionesTomadas: e.target.value })}
              className="w-full px-3 py-2 bg-neutral-900 border border-neutral-700 rounded-xl text-xs text-neutral-100 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 leading-relaxed"
            />
          </div>

          {formData.notes && (
            <div className="p-3 bg-neutral-900 border border-neutral-800 rounded-xl text-xs text-neutral-300 flex items-start gap-2">
              <Sparkles className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-emerald-400">Nota de IA: </span>
                {formData.notes}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-neutral-800 flex items-center justify-between shrink-0">
          <div className="flex items-center space-x-2">
            <button
              onClick={handleSave}
              className="inline-flex items-center px-4 py-2 bg-neutral-800 hover:bg-neutral-700 text-neutral-100 font-semibold text-xs rounded-xl shadow-xs transition-colors space-x-1.5 border border-neutral-700"
            >
              <Save className="w-3.5 h-3.5 text-emerald-400" />
              <span>{isSaved ? '¡Guardado!' : 'Guardar Cambios'}</span>
            </button>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => onExportSingle(formData)}
              className="inline-flex items-center px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs rounded-xl shadow-xs transition-colors space-x-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Exportar a Google Sheets</span>
            </button>
            <button
              onClick={onClose}
              className="px-3 py-2 border border-neutral-700 text-neutral-300 font-medium text-xs rounded-xl hover:bg-neutral-800 transition-colors"
            >
              Cerrar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
