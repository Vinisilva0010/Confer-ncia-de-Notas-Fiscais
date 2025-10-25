
import { ComparisonResult } from '../types';

// Declaration to inform TypeScript about the jsPDF global variables from the CDN script.
declare const jspdf: any;

/**
 * Generates a CSV string from the comparison result and triggers a download.
 * @param result The comparison result object.
 */
export const exportToCSV = (result: ComparisonResult) => {
  let csvContent = 'data:text/csv;charset=utf-8,';
  
  // Header section
  csvContent += `Relatório de Conferência - NF ${result.invoiceNumber}\n`;
  csvContent += `Fornecedor: ${result.supplierName}\n\n`;

  // Values summary
  csvContent += 'Tipo,Valor Nota,Valor Planilha,Diferença\n';
  csvContent += `Valor Total,${result.totalValue.invoice},${result.totalValue.spreadsheet},${result.totalValue.difference}\n`;
  csvContent += `ICMS,${result.icms.invoice},${result.icms.spreadsheet},${result.icms.difference}\n`;
  csvContent += `IPI,${result.ipi.invoice},${result.ipi.spreadsheet},${result.ipi.difference}\n`;
  csvContent += `ISS,${result.iss.invoice},${result.iss.spreadsheet},${result.iss.difference}\n\n`;

  // Items section
  csvContent += 'Status,Item,Qtd Nota,Qtd Planilha,Vlr. Unit. Nota,Vlr. Unit. Planilha\n';
  result.items.forEach(item => {
    const row = [
      item.overallStatus,
      `"${item.name}"`,
      item.invoiceQty ?? '',
      item.spreadsheetQty ?? '',
      item.invoiceUnitValue ?? '',
      item.spreadsheetUnitValue ?? '',
    ].join(',');
    csvContent += row + '\n';
  });

  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', `conferencia_nf_${result.invoiceNumber}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

/**
 * Generates a formatted PDF document from the comparison result and triggers a download.
 * Uses jsPDF and the jsPDF-autotable plugin.
 * @param result The comparison result object.
 */
export const exportToPDF = (result: ComparisonResult) => {
  const { jsPDF } = jspdf;
  const doc = new jsPDF();

  // Document Header
  doc.setFontSize(18);
  doc.text('Relatório de Conferência de Nota Fiscal', 14, 22);
  doc.setFontSize(11);
  doc.setTextColor(100);
  doc.text(`NF: ${result.invoiceNumber}`, 14, 30);
  doc.text(`Fornecedor: ${result.supplierName}`, 14, 36);

  // Values Comparison Table
  doc.autoTable({
    startY: 45,
    head: [['Tipo de Valor', 'Valor na Nota (R$)', 'Valor na Planilha (R$)', 'Diferença (R$)']],
    body: [
      ['Valor Total', result.totalValue.invoice.toFixed(2), result.totalValue.spreadsheet.toFixed(2), result.totalValue.difference.toFixed(2)],
      ['ICMS', result.icms.invoice.toFixed(2), result.icms.spreadsheet.toFixed(2), result.icms.difference.toFixed(2)],
      ['IPI', result.ipi.invoice.toFixed(2), result.ipi.spreadsheet.toFixed(2), result.ipi.difference.toFixed(2)],
      ['ISS', result.iss.invoice.toFixed(2), result.iss.spreadsheet.toFixed(2), result.iss.difference.toFixed(2)],
    ],
    theme: 'striped',
    headStyles: { fillColor: [41, 128, 185] },
  });

  // Items Comparison Table
  doc.autoTable({
    startY: doc.autoTable.previous.finalY + 10,
    head: [['Status', 'Item', 'Qtd (Nota)', 'Qtd (Planilha)', 'Vlr. Unit (Nota)', 'Vlr. Unit (Planilha)']],
    body: result.items.map(item => [
      item.overallStatus,
      item.name,
      item.invoiceQty ?? '–',
      item.spreadsheetQty ?? '–',
      item.invoiceUnitValue?.toFixed(2) ?? '–',
      item.spreadsheetUnitValue?.toFixed(2) ?? '–',
    ]),
    theme: 'grid',
    headStyles: { fillColor: [41, 128, 185] },
    didParseCell: (data: any) => {
        // Color rows based on status
        const status = data.row.raw[0];
        if (status === 'DIVERGÊNCIA') data.cell.styles.fillColor = [255, 235, 238]; // light red
        if (status === 'EXTRA') data.cell.styles.fillColor = [232, 245, 253]; // light blue
        if (status === 'FALTANDO') data.cell.styles.fillColor = [255, 248, 225]; // light yellow
    }
  });

  doc.save(`conferencia_nf_${result.invoiceNumber}.pdf`);
};
