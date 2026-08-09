import React from 'react';
import { User } from 'firebase/auth';
import { FileSpreadsheet, Download, LogOut, CheckCircle, ShieldCheck, Sparkles } from 'lucide-react';

interface HeaderProps {
  user: User | null;
  needsAuth: boolean;
  onLoginClick: () => void;
  onLogoutClick: () => void;
  onDownloadSample: () => void;
  isDownloadingSample: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  user,
  needsAuth,
  onLoginClick,
  onLogoutClick,
  onDownloadSample,
  isDownloadingSample,
}) => {
  return (
    <header className="bg-[#111112] border-b border-neutral-800 sticky top-0 z-30 shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo & Name */}
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-500 text-black flex items-center justify-center font-bold shadow-xs">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-base font-bold text-neutral-100 tracking-tight">
                  Sheet<span className="text-emerald-500">Sync</span> AI
                </h1>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-950/80 text-emerald-400 border border-emerald-800/60">
                  <Sparkles className="w-3 h-3 mr-1 text-emerald-400" />
                  Gemini AI
                </span>
              </div>
              <p className="text-[11px] text-neutral-400">
                Extracción automática XLSX & Sincronización a Google Sheets
              </p>
            </div>
          </div>

          {/* Action & Auth Controls */}
          <div className="flex items-center space-x-3">
            <button
              onClick={onDownloadSample}
              disabled={isDownloadingSample}
              className="inline-flex items-center px-3 py-1.5 border border-neutral-700 rounded-lg text-xs font-medium text-neutral-300 bg-neutral-900 hover:bg-neutral-800 hover:text-white transition-colors shadow-xs"
              title="Descargar una planilla XLSX de ejemplo para probar"
            >
              <Download className="w-3.5 h-3.5 mr-1.5 text-emerald-500" />
              {isDownloadingSample ? 'Descargando...' : 'Planilla Ejemplo (.xlsx)'}
            </button>

            {/* Google Auth Status Pill */}
            {user ? (
              <div className="flex items-center space-x-2 pl-2 border-l border-neutral-800">
                <div className="flex items-center space-x-2 bg-neutral-900 rounded-full py-1 px-3 border border-neutral-800">
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || 'Usuario'}
                      className="w-5 h-5 rounded-full"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold">
                      {user.email?.charAt(0).toUpperCase() || 'U'}
                    </div>
                  )}
                  <span className="text-xs font-medium text-neutral-200 truncate max-w-[120px]">
                    {user.displayName || user.email?.split('@')[0]}
                  </span>
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                </div>

                <button
                  onClick={onLogoutClick}
                  className="p-1.5 text-neutral-400 hover:text-neutral-200 hover:bg-neutral-800 rounded-lg transition-colors"
                  title="Cerrar sesión"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={onLoginClick}
                className="inline-flex items-center px-3.5 py-1.5 bg-neutral-900 hover:bg-neutral-800 text-neutral-200 border border-neutral-700 rounded-lg text-xs font-semibold transition-colors space-x-2"
              >
                <div className="w-4 h-4">
                  <svg viewBox="0 0 48 48" className="w-full h-full">
                    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                  </svg>
                </div>
                <span>Conectar Google Sheets</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
