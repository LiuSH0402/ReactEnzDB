type Table = { name: string; columns: string[]; rows: unknown[][] };
function xml(value: unknown): string {
  return String(value ?? "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}
/** SpreadsheetML, with text cells to preserve identifiers and prevent formula evaluation. */
export function spreadsheetXml(tables: Table[]): string {
  const sheets: string[] = [];
  for (const [index, table] of tables.entries()) {
    for (let start = 0; start < Math.max(1, table.rows.length); start += 65_535) {
      const name = `${index + 1}_${table.name.replace(/[\\/?*\[\]:]/g, "_").slice(0, 18)}_${1 + start / 65_535}`;
      const rows = [table.columns, ...table.rows.slice(start, start + 65_535)];
      sheets.push(`<Worksheet ss:Name="${xml(name)}"><Table>${rows.map(row => `<Row>${row.map(cell => `<Cell><Data ss:Type="String">${xml(cell)}</Data></Cell>`).join("")}</Row>`).join("")}</Table></Worksheet>`);
    }
  }
  return `<?xml version="1.0" encoding="UTF-8"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">${sheets.join("")}</Workbook>`;
}
