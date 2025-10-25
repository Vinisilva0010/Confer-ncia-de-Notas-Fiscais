
import { Invoice, SpreadsheetData, ComparisonResult, ValueComparison, ItemComparison, ComparisonSummary } from '../types';

/**
 * Normalizes a string for comparison by converting to lowercase and trimming whitespace.
 * @param str The string to normalize.
 * @returns The normalized string.
 */
const normalizeString = (str: string): string => str.toLowerCase().trim();

/**
 * Compares two numerical values and returns a structured comparison object.
 * @param invoiceVal The value from the invoice.
 * @param spreadsheetVal The value from the spreadsheet.
 * @returns A ValueComparison object.
 */
const compareValues = (invoiceVal: number, spreadsheetVal: number): ValueComparison => {
  const difference = invoiceVal - spreadsheetVal;
  return {
    invoice: invoiceVal,
    spreadsheet: spreadsheetVal,
    difference,
    status: Math.abs(difference) > 0.001 ? 'DIVERGÊNCIA' : 'OK',
  };
};

/**
 * The main function to compare invoice data against spreadsheet data.
 * It performs a detailed check on totals, taxes, and individual items.
 * @param invoice The complete invoice data object.
 * @param spreadsheet The parsed spreadsheet data object.
 * @returns A comprehensive ComparisonResult object.
 */
export const compareData = (invoice: Invoice, spreadsheet: SpreadsheetData): ComparisonResult => {
  // Compare high-level numerical values.
  const totalValueComparison = compareValues(invoice.totalValue, spreadsheet.totalValue);
  const icmsComparison = compareValues(invoice.icms, spreadsheet.icms);
  const ipiComparison = compareValues(invoice.ipi, spreadsheet.ipi);
  const issComparison = compareValues(invoice.iss, spreadsheet.iss);

  // Use maps for efficient item lookup.
  const invoiceItemsMap = new Map(invoice.items.map(item => [normalizeString(item.name), item]));
  const spreadsheetItemsMap = new Map(spreadsheet.items.map(item => [normalizeString(item.name), item]));

  const itemComparisons: ItemComparison[] = [];
  const allItemKeys = new Set([...invoiceItemsMap.keys(), ...spreadsheetItemsMap.keys()]);

  // Iterate over all unique item names from both sources.
  allItemKeys.forEach(key => {
    const invoiceItem = invoiceItemsMap.get(key);
    const spreadsheetItem = spreadsheetItemsMap.get(key);

    if (invoiceItem && spreadsheetItem) {
      // Item exists in both: compare quantity and unit value.
      const qtyStatus = Math.abs(invoiceItem.quantity - spreadsheetItem.quantity) > 0.001 ? 'DIVERGÊNCIA' : 'OK';
      const priceStatus = Math.abs(invoiceItem.unitValue - spreadsheetItem.unitValue) > 0.001 ? 'DIVERGÊNCIA' : 'OK';
      itemComparisons.push({
        name: invoiceItem.name,
        invoiceQty: invoiceItem.quantity,
        spreadsheetQty: spreadsheetItem.quantity,
        invoiceUnitValue: invoiceItem.unitValue,
        spreadsheetUnitValue: spreadsheetItem.unitValue,
        qtyStatus,
        priceStatus,
        overallStatus: qtyStatus === 'DIVERGÊNCIA' || priceStatus === 'DIVERGÊNCIA' ? 'DIVERGÊNCIA' : 'OK',
      });
    } else if (invoiceItem) {
      // Item only in invoice: it's an extra item.
      itemComparisons.push({
        name: invoiceItem.name,
        invoiceQty: invoiceItem.quantity,
        invoiceUnitValue: invoiceItem.unitValue,
        qtyStatus: 'DIVERGÊNCIA',
        priceStatus: 'DIVERGÊNCIA',
        overallStatus: 'EXTRA',
      });
    } else if (spreadsheetItem) {
      // Item only in spreadsheet: it's a missing item.
      itemComparisons.push({
        name: spreadsheetItem.name,
        spreadsheetQty: spreadsheetItem.quantity,
        spreadsheetUnitValue: spreadsheetItem.unitValue,
        qtyStatus: 'DIVERGÊNCIA',
        priceStatus: 'DIVERGÊNCIA',
        overallStatus: 'FALTANDO',
      });
    }
  });
  
  // Sort items to group by status for better readability.
  itemComparisons.sort((a, b) => a.name.localeCompare(b.name));

  // Generate a final summary of all discrepancies.
  const summary: ComparisonSummary = {
    totalValueDiff: totalValueComparison.difference,
    taxDiff: icmsComparison.difference + ipiComparison.difference + issComparison.difference,
    extraItemsCount: itemComparisons.filter(item => item.overallStatus === 'EXTRA').length,
    missingItemsCount: itemComparisons.filter(item => item.overallStatus === 'FALTANDO').length,
    itemValueDiffCount: itemComparisons.filter(item => item.overallStatus === 'DIVERGÊNCIA').length,
    get hasDiscrepancy() {
      return this.totalValueDiff !== 0 || this.taxDiff !== 0 || this.extraItemsCount > 0 || this.missingItemsCount > 0 || this.itemValueDiffCount > 0;
    }
  };

  return {
    invoiceNumber: invoice.invoiceNumber,
    supplierName: invoice.supplierName,
    totalValue: totalValueComparison,
    icms: icmsComparison,
    ipi: ipiComparison,
    iss: issComparison,
    items: itemComparisons,
    summary,
  };
};
