export interface ExtractedComplaint {
  id: string;
  fileName: string;
  fileSize: number;
  uploadedAt: string;
  fecha: string;
  numeroReporte: string;
  nombreCliente: string;
  codigoCliente: string;
  correo: string;
  telefono: string;
  descripcionQueja: string;
  accionesTomadas: string;
  confidenceScore: number;
  notes?: string;
  exported: boolean;
  exportedAt?: string;
  spreadsheetId?: string;
  spreadsheetUrl?: string;
  status: 'pending' | 'processing' | 'extracted' | 'error' | 'exported';
  errorMessage?: string;
}

export interface GoogleSheetInfo {
  id: string;
  title: string;
  url: string;
  sheets?: string[];
}

export interface ParsingResponse {
  success: boolean;
  records: ExtractedComplaint[];
  error?: string;
}

export interface ExportResult {
  success: boolean;
  spreadsheetId: string;
  spreadsheetUrl: string;
  rowsExported: number;
  error?: string;
}
