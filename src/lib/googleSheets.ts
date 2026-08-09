import { ExtractedComplaint, GoogleSheetInfo, ExportResult } from '../types';

/**
 * Creates a new Google Sheet spreadsheet for tracking complaints
 */
export async function createGoogleSheet(
  accessToken: string,
  title: string = 'Control de Planillas y Quejas'
): Promise<GoogleSheetInfo> {
  const response = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      properties: {
        title: title,
      },
      sheets: [
        {
          properties: {
            title: 'Planillas Extraídas',
            gridProperties: {
              frozenRowCount: 1,
            },
          },
          data: [
            {
              startRow: 0,
              startColumn: 0,
              rowData: [
                {
                  values: [
                    { userEnteredValue: { stringValue: 'Fecha' }, userEnteredFormat: { textFormat: { bold: true }, backgroundColor: { red: 0.9, green: 0.93, blue: 0.98 } } },
                    { userEnteredValue: { stringValue: 'N° Reporte' }, userEnteredFormat: { textFormat: { bold: true }, backgroundColor: { red: 0.9, green: 0.93, blue: 0.98 } } },
                    { userEnteredValue: { stringValue: 'Nombre Cliente' }, userEnteredFormat: { textFormat: { bold: true }, backgroundColor: { red: 0.9, green: 0.93, blue: 0.98 } } },
                    { userEnteredValue: { stringValue: 'Código Cliente' }, userEnteredFormat: { textFormat: { bold: true }, backgroundColor: { red: 0.9, green: 0.93, blue: 0.98 } } },
                    { userEnteredValue: { stringValue: 'Correo' }, userEnteredFormat: { textFormat: { bold: true }, backgroundColor: { red: 0.9, green: 0.93, blue: 0.98 } } },
                    { userEnteredValue: { stringValue: 'Teléfono' }, userEnteredFormat: { textFormat: { bold: true }, backgroundColor: { red: 0.9, green: 0.93, blue: 0.98 } } },
                    { userEnteredValue: { stringValue: 'Descripción de la Queja' }, userEnteredFormat: { textFormat: { bold: true }, backgroundColor: { red: 0.9, green: 0.93, blue: 0.98 } } },
                    { userEnteredValue: { stringValue: 'Acciones Tomadas' }, userEnteredFormat: { textFormat: { bold: true }, backgroundColor: { red: 0.9, green: 0.93, blue: 0.98 } } },
                    { userEnteredValue: { stringValue: 'Archivo Origen' }, userEnteredFormat: { textFormat: { bold: true }, backgroundColor: { red: 0.9, green: 0.93, blue: 0.98 } } },
                    { userEnteredValue: { stringValue: 'Fecha Registro' }, userEnteredFormat: { textFormat: { bold: true }, backgroundColor: { red: 0.9, green: 0.93, blue: 0.98 } } },
                  ],
                },
              ],
            },
          ],
        },
      ],
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Error creando Hoja de Google: ${response.status} - ${errText}`);
  }

  const data = await response.json();
  const spreadsheetId = data.spreadsheetId;
  const url = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`;

  return {
    id: spreadsheetId,
    title: data.properties?.title || title,
    url,
    sheets: data.sheets?.map((s: any) => s.properties?.title) || ['Planillas Extraídas'],
  };
}

/**
 * Extracts spreadsheet ID from Google Sheet URL or raw ID string
 */
export function extractSpreadsheetId(urlOrId: string): string {
  const trimmed = urlOrId.trim();
  if (trimmed.includes('/spreadsheets/d/')) {
    const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
    if (match && match[1]) {
      return match[1];
    }
  }
  return trimmed;
}

/**
 * Fetches sheet details (tabs) for an existing spreadsheet
 */
export async function getSpreadsheetDetails(
  accessToken: string,
  spreadsheetId: string
): Promise<GoogleSheetInfo> {
  const id = extractSpreadsheetId(spreadsheetId);
  const response = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${id}?fields=spreadsheetId,properties.title,sheets.properties.title`, {
    headers: {
      'Authorization': `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    const errText = await response.text();
    if (response.status === 404) {
      throw new Error('No se encontró la hoja de Google. Verifica el enlace o ID proporcionado.');
    }
    if (response.status === 403) {
      throw new Error('No tienes permisos para acceder a esta Hoja de Google. Asegúrate de iniciar sesión con la cuenta adecuada.');
    }
    throw new Error(`Error obteniendo detalles de la Hoja: ${errText}`);
  }

  const data = await response.json();
  return {
    id: data.spreadsheetId,
    title: data.properties?.title || 'Hoja de Google',
    url: `https://docs.google.com/spreadsheets/d/${data.spreadsheetId}/edit`,
    sheets: data.sheets?.map((s: any) => s.properties?.title) || ['Sheet1'],
  };
}

/**
 * Appends extracted complaint records to a Google Sheet
 */
export async function appendRecordsToGoogleSheet(
  accessToken: string,
  spreadsheetId: string,
  records: ExtractedComplaint[],
  sheetName: string = 'Planillas Extraídas'
): Promise<ExportResult> {
  const id = extractSpreadsheetId(spreadsheetId);

  // Prepare values matrix
  const now = new Date().toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' });
  const values = records.map((rec) => [
    rec.fecha || '',
    rec.numeroReporte || '',
    rec.nombreCliente || '',
    rec.codigoCliente || '',
    rec.correo || '',
    rec.telefono || '',
    rec.descripcionQueja || '',
    rec.accionesTomadas || '',
    rec.fileName || '',
    now,
  ]);

  const range = encodeURIComponent(`${sheetName}!A:J`);
  const endpoint = `https://sheets.googleapis.com/v4/spreadsheets/${id}/values/${range}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      range: `${sheetName}!A:J`,
      majorDimension: 'ROWS',
      values: values,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Error exportando registros a la Hoja: ${response.status} - ${errText}`);
  }

  const spreadsheetUrl = `https://docs.google.com/spreadsheets/d/${id}/edit`;

  return {
    success: true,
    spreadsheetId: id,
    spreadsheetUrl,
    rowsExported: records.length,
  };
}
