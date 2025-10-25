
import React from 'react';
import { ComparisonResult, ItemComparison } from '../types';
import { exportToCSV, exportToPDF } from '../services/exportService';

interface ComparisonViewProps {
  result: ComparisonResult;
  onNewComparison: () => void;
}

// A reusable badge component for displaying status.
const StatusBadge: React.FC<{ status: ItemComparison['overallStatus'] }> = ({ status }) => {
  const styles = {
    'OK': 'bg-green-500/20 text-green-400',
    'DIVERGÊNCIA': 'bg-red-500/20 text-red-400',
    'EXTRA': 'bg-blue-500/20 text-blue-400',
    'FALTANDO': 'bg-yellow-500/20 text-yellow-400',
  };
  return <span className={`px-2.5 py-1 text-xs font-semibold rounded-full ${styles[status]}`}>{status}</span>;
};

// Component to display a single comparison value (e.g., total, tax).
const ValueDisplay: React.FC<{ label: string; value: number; isDiff?: boolean }> = ({ label, value, isDiff = false }) => {
  const isNegative = isDiff && value < 0;
  const isPositive = isDiff && value > 0;
  const colorClass = isNegative ? 'text-red-400' : isPositive ? 'text-yellow-400' : 'text-gray-300';
  
  return (
    <div>
      <p className="text-sm text-gray-400">{label}</p>
      <p className={`text-2xl font-bold ${colorClass}`}>{value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</p>
    </div>
  );
};

const ComparisonView: React.FC<ComparisonViewProps> = ({ result, onNewComparison }) => {
  const { summary } = result;

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header and Actions */}
      <div className="flex flex-col md:flex-row justify-between items-center gap-4">
        <div>
            <h2 className="text-3xl font-bold text-white">Resultado da Conferência</h2>
            <p className="text-gray-400">NF: {result.invoiceNumber} | Fornecedor: {result.supplierName}</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => exportToCSV(result)} className="bg-gray-700 hover:bg-gray-600 text-white font-bold py-2 px-4 rounded-lg transition-colors">Exportar CSV</button>
          <button onClick={() => exportToPDF(result)} className="bg-gray-700 hover:bg-gray-600 text-white font-bold py-2 px-4 rounded-lg transition-colors">Exportar PDF</button>
          <button onClick={onNewComparison} className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2 px-4 rounded-lg transition-colors">Nova Conferência</button>
        </div>
      </div>

      {/* Summary Card */}
      <div className={`p-6 rounded-xl border ${summary.hasDiscrepancy ? 'bg-red-900/30 border-red-700' : 'bg-green-900/30 border-green-700'}`}>
        <h3 className={`text-2xl font-bold mb-4 ${summary.hasDiscrepancy ? 'text-red-300' : 'text-green-300'}`}>
          {summary.hasDiscrepancy ? '⚠️ Divergências Encontradas' : '✅ Tudo Certo!'}
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            <ValueDisplay label="Diferença no Valor Total" value={result.totalValue.difference} isDiff/>
            <ValueDisplay label="Diferença nos Impostos" value={summary.taxDiff} isDiff/>
            <div >
                <p className="text-sm text-gray-400">Itens com Divergência</p>
                <p className="text-2xl font-bold text-yellow-400">{summary.itemValueDiffCount}</p>
            </div>
             <div>
                <p className="text-sm text-gray-400">Itens Extras/Faltando</p>
                <p className="text-2xl font-bold text-yellow-400">{summary.extraItemsCount} / {summary.missingItemsCount}</p>
            </div>
        </div>
      </div>

      {/* Detailed Values Comparison */}
      <div className="bg-gray-800/50 p-6 rounded-xl border border-gray-700">
          <h3 className="text-xl font-bold mb-4">Comparativo de Valores e Impostos</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Table Headers */}
              <div className="hidden md:grid grid-cols-4 col-span-3 text-sm font-semibold text-gray-400">
                  <span className="col-span-1"></span>
                  <span className="col-span-1">Valor na Nota</span>
                  <span className="col-span-1">Valor na Planilha</span>
                  <span className="col-span-1">Diferença</span>
              </div>
              {/* Total Value */}
              <div className="col-span-3 grid grid-cols-2 md:grid-cols-4 items-center border-b border-gray-700 pb-2">
                  <span className="font-semibold text-white">Valor Total</span>
                  <span className={result.totalValue.status === 'DIVERGÊNCIA' ? 'text-red-400' : ''}>{result.totalValue.invoice.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                  <span className={result.totalValue.status === 'DIVERGÊNCIA' ? 'text-red-400' : ''}>{result.totalValue.spreadsheet.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                  <span className={result.totalValue.difference !== 0 ? 'text-yellow-400 font-bold' : ''}>{result.totalValue.difference.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
              </div>
              {/* Other taxes follow the same pattern */}
          </div>
      </div>

      {/* Items Comparison Table */}
      <div className="bg-gray-800/50 rounded-xl border border-gray-700 overflow-hidden">
        <h3 className="text-xl font-bold p-6">Comparativo de Itens</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-gray-900/50">
              <tr>
                <th className="p-4">Status</th>
                <th className="p-4">Item</th>
                <th className="p-4 text-right">Qtd. (Nota)</th>
                <th className="p-4 text-right">Qtd. (Planilha)</th>
                <th className="p-4 text-right">Vlr. Unit. (Nota)</th>
                <th className="p-4 text-right">Vlr. Unit. (Planilha)</th>
              </tr>
            </thead>
            <tbody>
              {result.items.map((item, index) => (
                <tr key={index} className="border-t border-gray-700 hover:bg-gray-700/50">
                  <td className="p-4"><StatusBadge status={item.overallStatus} /></td>
                  <td className="p-4 font-medium text-white">{item.name}</td>
                  <td className={`p-4 text-right ${item.qtyStatus === 'DIVERGÊNCIA' ? 'text-red-400 font-bold' : ''}`}>{item.invoiceQty ?? '–'}</td>
                  <td className={`p-4 text-right ${item.qtyStatus === 'DIVERGÊNCIA' ? 'text-red-400 font-bold' : ''}`}>{item.spreadsheetQty ?? '–'}</td>
                  <td className={`p-4 text-right ${item.priceStatus === 'DIVERGÊNCIA' ? 'text-red-400 font-bold' : ''}`}>{item.invoiceUnitValue?.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) ?? '–'}</td>
                  <td className={`p-4 text-right ${item.priceStatus === 'DIVERGÊNCIA' ? 'text-red-400 font-bold' : ''}`}>{item.spreadsheetUnitValue?.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) ?? '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ComparisonView;
