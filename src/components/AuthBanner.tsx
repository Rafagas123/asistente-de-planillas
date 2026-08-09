import React from 'react';
import { User } from 'firebase/auth';
import { ShieldAlert, Table, ArrowRight, CheckCircle2 } from 'lucide-react';

interface AuthBannerProps {
  user: User | null;
  needsAuth: boolean;
  onLoginClick: () => void;
  isLoggingIn: boolean;
}

export const AuthBanner: React.FC<AuthBannerProps> = ({
  user,
  needsAuth,
  onLoginClick,
  isLoggingIn,
}) => {
  if (user && !needsAuth) {
    return null; // User is authenticated and token ready
  }

  return (
    <div className="bg-[#111112] border border-neutral-800 rounded-2xl p-5 mb-6 shadow-md">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start space-x-3.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0 shadow-xs mt-0.5">
            <Table className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-neutral-100 flex items-center gap-2">
              Conecta tu cuenta de Google para exportar a Google Sheets
            </h3>
            <p className="text-xs text-neutral-400 mt-1 max-w-2xl leading-relaxed">
              Inicia sesión para autorizar el acceso seguro a Google Sheets. Podrás crear automáticamente una nueva hoja de cálculo para llevar el control de tus planillas o agregar filas a una hoja existente con un solo clic.
            </p>
            <div className="flex flex-wrap items-center gap-3 mt-2 text-[11px] text-neutral-400 font-medium">
              <span className="flex items-center text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                Permisos directos con tu cuenta
              </span>
              <span className="flex items-center text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5 mr-1" />
                Sin almacenamiento de contraseñas
              </span>
            </div>
          </div>
        </div>

        <div className="shrink-0">
          <button
            onClick={onLoginClick}
            disabled={isLoggingIn}
            className="w-full md:w-auto inline-flex items-center justify-center px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-xs transition-colors"
          >
            {isLoggingIn ? (
              <span>Conectando...</span>
            ) : (
              <>
                <span>Iniciar Sesión con Google</span>
                <ArrowRight className="w-4 h-4 ml-2" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
