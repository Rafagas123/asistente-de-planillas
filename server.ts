import express from "express";
import path from "path";
import multer from "multer";
import ExcelJS from "exceljs";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";

const app = express();
const PORT = 3000;

app.use(express.json());

// Setup Multer for memory upload handling
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 }, // 15MB limit
});

// Helper to convert an ExcelJS workbook into a clean, human & AI readable text representation
async function parseWorkbookToText(buffer: Buffer): Promise<string> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer as any);

  let fullOutput = "";

  workbook.eachSheet((worksheet, sheetId) => {
    fullOutput += `--- HOJA #${sheetId}: "${worksheet.name}" ---\n`;
    
    // Extract non-empty row values
    worksheet.eachRow({ includeEmpty: false }, (row, rowNumber) => {
      const rowValues: string[] = [];
      row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
        let textVal = "";
        if (cell.value !== null && cell.value !== undefined) {
          if (typeof cell.value === "object") {
            if ("result" in cell.value && cell.value.result !== undefined) {
              textVal = String(cell.value.result);
            } else if ("richText" in cell.value && Array.isArray((cell.value as any).richText)) {
              textVal = (cell.value as any).richText.map((t: any) => t.text).join("");
            } else if ("text" in cell.value) {
              textVal = String((cell.value as any).text);
            } else if (cell.value instanceof Date) {
              textVal = cell.value.toISOString().split("T")[0];
            } else {
              textVal = JSON.stringify(cell.value);
            }
          } else {
            textVal = String(cell.value);
          }
        }
        if (textVal.trim()) {
          rowValues.push(`[Col ${colNumber}]: ${textVal.trim()}`);
        }
      });

      if (rowValues.length > 0) {
        fullOutput += `Fila ${rowNumber}: ${rowValues.join(" | ")}\n`;
      }
    });

    fullOutput += "\n";
  });

  return fullOutput;
}

// Gemini AI Client setup
function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY no está configurada en las variables de entorno.");
  }
  return new GoogleGenAI({ apiKey });
}

// Endpoint: Parse XLSX file(s) and extract complaints via Gemini
app.post("/api/parse-xlsx", upload.array("files", 10), async (req: express.Request, res: express.Response) => {
  try {
    const files = req.files as Express.Multer.File[];
    if (!files || files.length === 0) {
      res.status(400).json({ success: false, error: "No se subieron archivos XLSX." });
      return;
    }

    const ai = getGeminiClient();
    const allExtractedRecords: any[] = [];

    for (const file of files) {
      const fileId = `file_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const fileName = file.originalname;
      const fileSize = file.size;

      try {
        const textContent = await parseWorkbookToText(file.buffer);

        if (!textContent.trim()) {
          allExtractedRecords.push({
            id: `${fileId}_0`,
            fileName,
            fileSize,
            uploadedAt: new Date().toISOString(),
            fecha: "N/A",
            numeroReporte: "N/A",
            nombreCliente: "N/A",
            codigoCliente: "N/A",
            correo: "N/A",
            telefono: "N/A",
            descripcionQueja: "El archivo parece estar vacío o no contiene texto legible.",
            accionesTomadas: "N/A",
            confidenceScore: 0,
            status: "error",
            errorMessage: "El archivo no contiene celdas con datos.",
            exported: false,
          });
          continue;
        }

        const prompt = `
Eres un asistente experto en procesamiento y extracción de planillas de reclamaciones y quejas de clientes.
Analiza la siguiente estructura y contenido extraído de un archivo Excel (${fileName}):

--- INICIO DE CONTENIDO DEL ARCHIVO EXCEL ---
${textContent}
--- FIN DE CONTENIDO DEL ARCHIVO EXCEL ---

Tu tarea es identificar y extraer CADA UNA de las quejas o reportes presentes en esta planilla.
Si el archivo es un formulario individual de 1 sola queja, extrae 1 registro.
Si el archivo contiene una tabla o lista de múltiples quejas, extrae cada fila como un registro independiente.

Extrae exactamente los siguientes 8 campos obligatorios para cada registro:
1. "fecha": Fecha del reporte o de la queja. Si no es clara, pon la fecha encontrada o un aproximado.
2. "numeroReporte": Número del reporte, folio, ID de reclamo, número de ticket o caso.
3. "nombreCliente": Nombre del cliente o persona que interpuso la queja.
4. "codigoCliente": Código, ID de cliente, RUT, DNI o número de cuenta del cliente.
5. "correo": Correo electrónico del cliente.
6. "telefono": Número de teléfono o celular de contacto.
7. "descripcionQueja": Descripción detallada de la queja o motivo del reclamo.
8. "accionesTomadas": Acciones tomadas, soluciones ofrecidas, estado del caso o seguimiento.

Si algún dato no se encuentra en el archivo, indica "No especificado".
Evalúa también tu nivel de confianza ("confidenceScore") de 0 a 100 en la precisión de la extracción.
`;

        const responseSchema = {
          type: Type.OBJECT,
          properties: {
            records: {
              type: Type.ARRAY,
              description: "Lista de registros de quejas extraídos.",
              items: {
                type: Type.OBJECT,
                properties: {
                  fecha: { type: Type.STRING },
                  numeroReporte: { type: Type.STRING },
                  nombreCliente: { type: Type.STRING },
                  codigoCliente: { type: Type.STRING },
                  correo: { type: Type.STRING },
                  telefono: { type: Type.STRING },
                  descripcionQueja: { type: Type.STRING },
                  accionesTomadas: { type: Type.STRING },
                  confidenceScore: { type: Type.NUMBER },
                  notes: { type: Type.STRING },
                },
                required: [
                  "fecha",
                  "numeroReporte",
                  "nombreCliente",
                  "codigoCliente",
                  "correo",
                  "telefono",
                  "descripcionQueja",
                  "accionesTomadas",
                ],
              },
            },
          },
          required: ["records"],
        };

        const response = await ai.models.generateContent({
          model: "gemini-2.5-flash",
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            responseSchema: responseSchema as any,
            temperature: 0.1,
          },
        });

        const resultJson = JSON.parse(response.text || '{"records":[]}');
        const records = resultJson.records || [];

        if (records.length === 0) {
          allExtractedRecords.push({
            id: `${fileId}_0`,
            fileName,
            fileSize,
            uploadedAt: new Date().toISOString(),
            fecha: "No especificado",
            numeroReporte: "No especificado",
            nombreCliente: "No especificado",
            codigoCliente: "No especificado",
            correo: "No especificado",
            telefono: "No especificado",
            descripcionQueja: "No se identificaron datos de quejas en este archivo.",
            accionesTomadas: "No especificado",
            confidenceScore: 10,
            notes: "El modelo no detectó quejas estructuradas.",
            status: "extracted",
            exported: false,
          });
        } else {
          records.forEach((rec: any, idx: number) => {
            allExtractedRecords.push({
              id: `${fileId}_${idx}`,
              fileName,
              fileSize,
              uploadedAt: new Date().toISOString(),
              fecha: rec.fecha || "No especificado",
              numeroReporte: rec.numeroReporte || "No especificado",
              nombreCliente: rec.nombreCliente || "No especificado",
              codigoCliente: rec.codigoCliente || "No especificado",
              correo: rec.correo || "No especificado",
              telefono: rec.telefono || "No especificado",
              descripcionQueja: rec.descripcionQueja || "No especificado",
              accionesTomadas: rec.accionesTomadas || "No especificado",
              confidenceScore: typeof rec.confidenceScore === "number" ? rec.confidenceScore : 90,
              notes: rec.notes || "",
              status: "extracted",
              exported: false,
            });
          });
        }
      } catch (err: any) {
        console.error(`Error procesando archivo ${fileName}:`, err);
        allExtractedRecords.push({
          id: `${fileId}_err`,
          fileName,
          fileSize,
          uploadedAt: new Date().toISOString(),
          fecha: "Error",
          numeroReporte: "Error",
          nombreCliente: "Error",
          codigoCliente: "Error",
          correo: "Error",
          telefono: "Error",
          descripcionQueja: "Fallo al procesar el archivo Excel.",
          accionesTomadas: "Error",
          confidenceScore: 0,
          status: "error",
          errorMessage: err.message || "Error al analizar el contenido con IA.",
          exported: false,
        });
      }
    }

    res.json({ success: true, records: allExtractedRecords });
  } catch (error: any) {
    console.error("Error general en /api/parse-xlsx:", error);
    res.status(500).json({ success: false, error: error.message || "Error interno del servidor." });
  }
});

// Endpoint: Generate & Download sample XLSX template
app.get("/api/sample-template", async (req: express.Request, res: express.Response) => {
  try {
    const workbook = new ExcelJS.Workbook();
    workbook.creator = "Extractor de Planillas AI";
    workbook.created = new Date();

    // Sheet 1: Tabular Complaints List
    const sheet1 = workbook.addWorksheet("Registro de Quejas");
    
    // Header style
    sheet1.columns = [
      { header: "Fecha del Reporte", key: "fecha", width: 15 },
      { header: "N° de Reporte / Folio", key: "reporte", width: 22 },
      { header: "Nombre del Cliente", key: "cliente", width: 25 },
      { header: "Código de Cliente", key: "codigo", width: 18 },
      { header: "Correo Electrónico", key: "correo", width: 28 },
      { header: "Teléfono de Contacto", key: "telefono", width: 18 },
      { header: "Descripción de la Queja", key: "queja", width: 45 },
      { header: "Acciones Tomadas / Solución", key: "acciones", width: 45 },
    ];

    sheet1.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
    sheet1.getRow(1).fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF2563EB" },
    };

    sheet1.addRows([
      {
        fecha: "2026-08-01",
        reporte: "REP-2026-001",
        cliente: "María Fernanda Gómez",
        codigo: "CLI-9842",
        correo: "mfgomez@email.com",
        telefono: "+56 9 8765 4321",
        queja: "El producto llegó con el empaque golpeado y la pantalla rayada.",
        acciones: "Se emitió nota de crédito y se programó el cambio exprés para el día siguiente.",
      },
      {
        fecha: "2026-08-03",
        reporte: "REP-2026-002",
        cliente: "Carlos Eduardo Mendoza",
        codigo: "CLI-1045",
        correo: "cmendoza.dev@gmail.com",
        telefono: "+52 55 1234 5678",
        queja: "Retraso de más de 5 días en la entrega de la factura electrónica mensual.",
        acciones: "Se re-envió la factura por correo prioritario y se actualizó su correo en el sistema CRM.",
      },
      {
        fecha: "2026-08-05",
        reporte: "REP-2026-003",
        cliente: "Empresa Inversiones Norte S.A.",
        codigo: "CORP-5021",
        correo: "soporte@inversionesnorte.com",
        telefono: "+57 601 334 9800",
        queja: "Desconexión intermitente en el servicio de servidor en la nube durante horario laboral.",
        acciones: "El equipo de infraestructura realizó migración de nodo y compensación del 15% en la mensualidad.",
      },
      {
        fecha: "2026-08-08",
        reporte: "REP-2026-004",
        cliente: "Lucía Ramírez Silva",
        codigo: "CLI-3321",
        correo: "lucia.ramirez@hotmail.com",
        telefono: "+34 612 345 678",
        queja: "Cobro duplicado en la tarjeta de crédito en la última renovación de suscripción.",
        acciones: "Se procesó el reembolso inmediato del cobro duplicado y se notificó al banco emisor.",
      },
    ]);

    // Sheet 2: Form-style Planilla Individual
    const sheet2 = workbook.addWorksheet("Formulario Individual");
    
    sheet2.getCell("A1").value = "PLANILLA DE ATENCIÓN DE RECLAMOS";
    sheet2.getCell("A1").font = { bold: true, size: 14 };
    
    sheet2.getCell("A3").value = "Fecha del Reporte:";
    sheet2.getCell("B3").value = "2026-08-09";
    sheet2.getCell("D3").value = "N° de Folio:";
    sheet2.getCell("E3").value = "FOL-88921";

    sheet2.getCell("A5").value = "Nombre del Cliente:";
    sheet2.getCell("B5").value = "Roberto Alejandro Plaza";
    sheet2.getCell("D5").value = "Código Cliente:";
    sheet2.getCell("E5").value = "CL-77120";

    sheet2.getCell("A7").value = "Correo de Contacto:";
    sheet2.getCell("B7").value = "roberto.plaza@empresa.org";
    sheet2.getCell("D7").value = "Teléfono:";
    sheet2.getCell("E7").value = "+54 11 4321 9876";

    sheet2.getCell("A9").value = "Descripción Detallada del Reclamo:";
    sheet2.getCell("A10").value = "El cliente reporta que el software presenta error 500 al intentar exportar los informes mensuales en formato PDF.";

    sheet2.getCell("A12").value = "Acciones Tomadas y Solución:";
    sheet2.getCell("A13").value = "Se aplicó el parche hotfix v2.4.1 en el servidor del cliente y se verificó la generación correcta del reporte en PDF.";

    const buffer = await workbook.xlsx.writeBuffer();

    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
    res.setHeader("Content-Disposition", 'attachment; filename="Planilla_Ejemplo_Quejas.xlsx"');
    res.send(buffer);
  } catch (err: any) {
    console.error("Error generando plantilla de ejemplo:", err);
    res.status(500).send("Error generando plantilla de ejemplo.");
  }
});

// Vite Middleware for development
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
