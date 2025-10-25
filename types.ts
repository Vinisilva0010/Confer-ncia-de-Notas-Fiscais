
// types.ts

/**
 * Represents a single item within an invoice.
 */
export interface InvoiceItem {
  id: string;
  name: string;
  quantity: number;
  unitValue: number;
}

/**
 * Represents the entire invoice data entered by the user.
 */
export interface Invoice {
  supplierName: string;
  invoiceNumber: string;
  issueDate: string;
  totalValue: number;
  icms: number;
  ipi: number;
  iss: number;
  items: InvoiceItem[];
}

/**
 * Represents the expected data parsed from a spreadsheet (CSV).
 */
export interface SpreadsheetData {
  totalValue: number;
  icms: number;
  ipi: number;
  iss: number;
  items: Omit<InvoiceItem, 'id'>[];
}

/**
 * Represents the comparison result for a single numerical value (e.g., total, tax).
 */
export interface ValueComparison {
  invoice: number;
  spreadsheet: number;
  difference: number;
  status: 'OK' | 'DIVERGÊNCIA';
}

/**
 * Represents the comparison result for a single item.
 */
export interface ItemComparison {
  name: string;
  invoiceQty?: number;
  spreadsheetQty?: number;
  invoiceUnitValue?: number;
  spreadsheetUnitValue?: number;
  qtyStatus: 'OK' | 'DIVERGÊNCIA';
  priceStatus: 'OK' | 'DIVERGÊNCIA';
  overallStatus: 'OK' | 'DIVERGÊNCIA' | 'EXTRA' | 'FALTANDO';
}

/**
 * A summary of all discrepancies found during the comparison.
 */
export interface ComparisonSummary {
  totalValueDiff: number;
  taxDiff: number;
  extraItemsCount: number;
  missingItemsCount: number;
  itemValueDiffCount: number;
  hasDiscrepancy: boolean;
}

/**
 * The complete, structured result of the comparison between an invoice and spreadsheet data.
 */
export interface ComparisonResult {
  invoiceNumber: string;
  supplierName: string;
  totalValue: ValueComparison;
  icms: ValueComparison;
  ipi: ValueComparison;
  iss: ValueComparison;
  items: ItemComparison[];
  summary: ComparisonSummary;
}
