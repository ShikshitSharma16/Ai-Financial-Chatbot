import fs from 'fs';
import path from 'path';
import pdfParse from 'pdf-parse';
import XLSX from 'xlsx';

export class DocumentProcessorService {
  static async processPdf(filePath) {
    try {
      const dataBuffer = fs.readFileSync(filePath);
      const data = await pdfParse(dataBuffer);
      const text = data.text || '';
      
      const lower = text.toLowerCase();
      return {
        file_name: path.basename(filePath),
        num_pages: data.numpages || 1,
        text: text.substring(0, 12000), // Safe context window limit
        sections_detected: {
          balance_sheet: lower.includes('balance sheet'),
          income_statement: lower.includes('income statement') || lower.includes('statement of operations'),
          risk_factors: lower.includes('risk factors')
        }
      };
    } catch (err) {
      console.error(`[DocumentProcessor] PDF parse error: ${err.message}`);
      return {
        file_name: path.basename(filePath),
        error: err.message,
        text: ''
      };
    }
  }

  static async processExcelOrCsv(filePath) {
    try {
      const workbook = XLSX.readFile(filePath);
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      const jsonRows = XLSX.utils.sheet_to_json(sheet);

      if (jsonRows.length === 0) {
        return { file_name: path.basename(filePath), preview: 'Empty sheet', anomalies: [] };
      }

      const columns = Object.keys(jsonRows[0]);
      const preview = JSON.stringify(jsonRows.slice(0, 5), null, 2);

      // Anomaly detection: numeric columns with > 35% period shifts
      const anomalies = [];
      for (const col of columns) {
        let prevVal = null;
        jsonRows.forEach((row, idx) => {
          const val = Number(row[col]);
          if (!isNaN(val) && val !== 0) {
            if (prevVal !== null) {
              const pctChange = ((val - prevVal) / Math.abs(prevVal)) * 100;
              if (Math.abs(pctChange) >= 35) {
                anomalies.push(`Column '${col}' row ${idx + 1}: sharp period shift of ${pctChange.toFixed(1)}%`);
              }
            }
            prevVal = val;
          }
        });
      }

      return {
        file_name: path.basename(filePath),
        shape: `${jsonRows.length} rows x ${columns.length} columns`,
        columns,
        preview,
        anomalies: anomalies.slice(0, 5)
      };
    } catch (err) {
      console.error(`[DocumentProcessor] Spreadsheet error: ${err.message}`);
      return { file_name: path.basename(filePath), error: err.message, preview: '' };
    }
  }
}
