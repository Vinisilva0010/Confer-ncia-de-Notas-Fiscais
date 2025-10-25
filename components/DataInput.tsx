import React, { useState, useCallback } from 'react';
import { Invoice, InvoiceItem, SpreadsheetData } from '../types';

interface DataInputProps {
  onCompare: (invoiceData: Invoice, spreadsheetData: SpreadsheetData) => void;
}

// Initial empty state for the invoice form.
const initialInvoiceState: Invoice = {
  supplierName: '',
  invoiceNumber: '',
  issueDate: new Date().toISOString().split('T')[0], // Default to today
  totalValue: 0,
  icms: 0,
  ipi: 0,
  iss: 0,
  items: [{ id: 'item-1', name: '', quantity: 1, unitValue: 0 }],
};

const DataInput: React.FC<DataInputProps> = ({ onCompare }) => {
  const [invoice, setInvoice] = useState<Invoice>(initialInvoiceState);
  const [spreadsheetCsv, setSpreadsheetCsv] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Handles changes in the main invoice fields (non-item fields).
  const handleInvoiceChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target;
    setInvoice(prev => ({
      ...prev,
      [name]: type === 'number' ? parseFloat(value) || 0 : value,
    }));
  }, []);

  // Handles changes within a specific item row.
  const handleItemChange = useCallback((id: string, field: keyof Omit<InvoiceItem, 'id'>, value: string) => {
    setInvoice(prev => ({
      ...prev,
      items: prev.items.map(item =>
        item.id === id ? { ...item, [field]: field === 'name' ? value : parseFloat(value) || 0 } : item
      ),
    }));
  }, []);

  // Adds a new, empty item row to the invoice.
  const addItem = useCallback(() => {
    setInvoice(prev => ({
      ...prev,
      items: [...prev.items, { id: `item-${Date.now()}`, name: '', quantity: 1, unitValue: 0 }],
    }));
  }, []);

  // Removes an item row by its ID.
  const removeItem = useCallback((id: string) => {
    setInvoice(prev => ({
      ...prev,
      items: prev.items.filter(item => item.id !== id),
    }));
  }, []);

  // Parses the pasted CSV data and triggers the comparison.
  const handleSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      // Basic validation
      if (!invoice.invoiceNumber || !invoice.supplierName || spreadsheetCsv.trim() === '') {
        throw new Error('Preencha todos os campos obrigatórios da nota e da planilha.');
      }

      // Parse spreadsheet data from CSV format.
      const lines = spreadsheetCsv.trim().split('\n');
      const spreadsheetItems: Omit<InvoiceItem, 'id'>[] = [];
      let spreadsheetTotal = 0, spreadsheetIcms = 0, spreadsheetIpi = 0, spreadsheetIss = 0;
      const errors: string[] = [];
      
       const parseCsvLine = (line: string): string[] => {
        const result: string[] = [];
        let current = '';
        let inQuotes = false;
        for (let i = 0; i < line.length; i++) {
            const char = line[i];
            if (char === '"' && (i === 0 || line[i - 1] !== '\\')) {
                inQuotes = !inQuotes;
            } else if (char === ',' && !inQuotes) {
                result.push(current.trim());
                current = '';
            } else {
                current += char;
            }
        }
        result.push(current.trim());
        
        return result.map(val => {
            if (val.startsWith('"') && val.endsWith('"')) {
                return val.slice(1, -1).replace(/""/g, '"');
            }
            return val;
        });
      };

      lines.forEach((line, index) => {
        if (!line.trim()) return;

        try {
            const parts = parseCsvLine(line);
            const key = parts[0]?.toLowerCase().trim();

            if (key.startsWith('total')) {
                if (parts.length < 2 || isNaN(parseFloat(parts[1]))) throw new Error('Valor total inválido ou ausente.');
                spreadsheetTotal = parseFloat(parts[1]);
            } else if (key.startsWith('icms')) {
                if (parts.length < 2 || isNaN(parseFloat(parts[1]))) throw new Error('Valor de ICMS inválido ou ausente.');
                spreadsheetIcms = parseFloat(parts[1]);
            } else if (key.startsWith('ipi')) {
                if (parts.length < 2 || isNaN(parseFloat(parts[1]))) throw new Error('Valor de IPI inválido ou ausente.');
                spreadsheetIpi = parseFloat(parts[1]);
            } else if (key.startsWith('iss')) {
                if (parts.length < 2 || isNaN(parseFloat(parts[1]))) throw new Error('Valor de ISS inválido ou ausente.');
                spreadsheetIss = parseFloat(parts[1]);
            } else {
                if (parts.length !== 3) {
                    throw new Error(`A linha deve conter 3 colunas: nome, quantidade, valor unitário. Encontradas: ${parts.length}.`);
                }
                const [name, quantityStr, unitValueStr] = parts;
                
                if (!name) throw new Error('O nome do item não pode estar vazio.');
                
                const quantity = parseFloat(quantityStr);
                if (isNaN(quantity)) throw new Error(`Valor de quantidade inválido: "${quantityStr}".`);

                const unitValue = parseFloat(unitValueStr);
                if (isNaN(unitValue)) throw new Error(`Valor unitário inválido: "${unitValueStr}".`);

                spreadsheetItems.push({ name, quantity, unitValue });
            }
        } catch (err: any) {
            errors.push(`Erro na linha ${index + 1}: ${err.message} (Conteúdo: "${line}")`);
        }
      });
      
      if (errors.length > 0) {
        throw new Error(errors.join('\n'));
      }

      if(spreadsheetTotal === 0 && spreadsheetItems.length > 0) {
        spreadsheetTotal = spreadsheetItems.reduce((acc, item) => acc + item.quantity * item.unitValue, 0) + spreadsheetIcms + spreadsheetIpi + spreadsheetIss;
      }
      
      const spreadsheetData: SpreadsheetData = {
          totalValue: spreadsheetTotal,
          icms: spreadsheetIcms,
          ipi: spreadsheetIpi,
          iss: spreadsheetIss,
          items: spreadsheetItems,
      };

      onCompare(invoice, spreadsheetData);
    } catch (err: any) {
      setError(err.message);
    }
  }, [invoice, spreadsheetCsv, onCompare]);

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
        {error && (
            <div className="bg-red-500/20 border border-red-500 text-red-300 p-4 rounded-lg">
                <p className="font-bold">Erro na Validação</p>
                <p className="whitespace-pre-wrap font-mono text-sm">{error}</p>
            </div>
        )}
        <p className="text-center text-gray-300 max-w-3xl mx-auto">
            Bem-vindo! Preencha os dados da Nota Fiscal no painel à esquerda e cole os dados da sua planilha no painel à direita. Depois, clique no botão para conferir instantaneamente.
        </p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
        {/* Invoice Data Section */}
        <div className="space-y-6 bg-gray-800/50 p-6 rounded-xl border border-gray-700">
          <h2 className="text-2xl font-bold text-indigo-400 border-b border-indigo-500/30 pb-3">1. Dados da Nota Fiscal</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-6">
            <div>
                <label htmlFor="supplierName" className="block text-sm font-medium text-gray-300 mb-1">Nome do Fornecedor</label>
                <input type="text" id="supplierName" name="supplierName" placeholder="Razão Social do Fornecedor" value={invoice.supplierName} onChange={handleInvoiceChange} className="w-full bg-gray-900 border border-gray-600 rounded-md p-3 focus:ring-indigo-500 focus:border-indigo-500" required />
            </div>
            <div>
                <label htmlFor="invoiceNumber" className="block text-sm font-medium text-gray-300 mb-1">Número da Nota</label>
                <input type="text" id="invoiceNumber" name="invoiceNumber" placeholder="Ex: 123456" value={invoice.invoiceNumber} onChange={handleInvoiceChange} className="w-full bg-gray-900 border border-gray-600 rounded-md p-3 focus:ring-indigo-500 focus:border-indigo-500" required />
            </div>
            <div className="sm:col-span-2">
                <label htmlFor="issueDate" className="block text-sm font-medium text-gray-300 mb-1">Data de Emissão</label>
                <input type="date" id="issueDate" name="issueDate" value={invoice.issueDate} onChange={handleInvoiceChange} className="w-full bg-gray-900 border border-gray-600 rounded-md p-3 focus:ring-indigo-500 focus:border-indigo-500" required />
            </div>
            <div>
                <label htmlFor="totalValue" className="block text-sm font-medium text-gray-300 mb-1">Valor Total (R$)</label>
                <input type="number" id="totalValue" name="totalValue" placeholder="0,00" value={invoice.totalValue} onChange={handleInvoiceChange} className="w-full bg-gray-900 border border-gray-600 rounded-md p-3 focus:ring-indigo-500 focus:border-indigo-500" step="0.01" required />
                <p className="text-xs text-gray-400 mt-1">O valor total que consta na NF.</p>
            </div>
            <div>
                <label htmlFor="icms" className="block text-sm font-medium text-gray-300 mb-1">ICMS (R$)</label>
                <input type="number" id="icms" name="icms" placeholder="0,00" value={invoice.icms} onChange={handleInvoiceChange} className="w-full bg-gray-900 border border-gray-600 rounded-md p-3 focus:ring-indigo-500 focus:border-indigo-500" step="0.01" />
            </div>
            <div>
                <label htmlFor="ipi" className="block text-sm font-medium text-gray-300 mb-1">IPI (R$)</label>
                <input type="number" id="ipi" name="ipi" placeholder="0,00" value={invoice.ipi} onChange={handleInvoiceChange} className="w-full bg-gray-900 border border-gray-600 rounded-md p-3 focus:ring-indigo-500 focus:border-indigo-500" step="0.01" />
            </div>
            <div>
                <label htmlFor="iss" className="block text-sm font-medium text-gray-300 mb-1">ISS (R$)</label>
                <input type="number" id="iss" name="iss" placeholder="0,00" value={invoice.iss} onChange={handleInvoiceChange} className="w-full bg-gray-900 border border-gray-600 rounded-md p-3 focus:ring-indigo-500 focus:border-indigo-500" step="0.01" />
            </div>
          </div>
          <h3 className="text-xl font-semibold pt-4">Itens da Nota</h3>
          <div className="space-y-3 max-h-80 overflow-y-auto pr-2">
            {invoice.items.map((item, index) => (
              <div key={item.id} className="grid grid-cols-12 gap-2 items-center">
                <input type="text" placeholder={`Descrição do Item ${index + 1}`} value={item.name} onChange={(e) => handleItemChange(item.id, 'name', e.target.value)} className="col-span-5 bg-gray-700 border border-gray-600 rounded-md p-2 focus:ring-indigo-500 focus:border-indigo-500" />
                <input type="number" placeholder="Qtd" value={item.quantity} onChange={(e) => handleItemChange(item.id, 'quantity', e.target.value)} className="col-span-3 bg-gray-700 border border-gray-600 rounded-md p-2 focus:ring-indigo-500 focus:border-indigo-500" step="any" />
                <input type="number" placeholder="Vlr. Unit." value={item.unitValue} onChange={(e) => handleItemChange(item.id, 'unitValue', e.target.value)} className="col-span-3 bg-gray-700 border border-gray-600 rounded-md p-2 focus:ring-indigo-500 focus:border-indigo-500" step="0.01" />
                <button type="button" onClick={() => removeItem(item.id)} className="col-span-1 text-red-400 hover:text-red-300 transition-colors" disabled={invoice.items.length <= 1}>
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                </button>
              </div>
            ))}
          </div>
          <button type="button" onClick={addItem} className="w-full bg-indigo-600/50 text-indigo-200 hover:bg-indigo-600/70 font-semibold py-2 px-4 rounded-lg transition-colors">Adicionar Item</button>
        </div>

        {/* Spreadsheet Data Section */}
        <div className="space-y-6 bg-gray-800/50 p-6 rounded-xl border border-gray-700 flex flex-col">
            <h2 className="text-2xl font-bold text-indigo-400 border-b border-indigo-500/30 pb-3">2. Dados da Planilha (CSV)</h2>
            <div>
                <h3 className="text-lg font-semibold text-gray-200 mb-2">Como Formatar os Dados</h3>
                <ul className="list-disc list-inside text-gray-400 text-sm space-y-1">
                    <li>Copie e cole as colunas da sua planilha (Excel, Sheets, etc).</li>
                    <li>Para itens, use o formato: <strong>Nome, Quantidade, Valor Unitário</strong>.</li>
                    <li>Para totais/impostos, use: <strong>total, valor</strong> ou <strong>icms, valor</strong>.</li>
                    <li>Se o nome de um item tiver vírgulas, coloque-o entre aspas duplas (<code>"Item, com vírgula"</code>).</li>
                </ul>
            </div>
            <p className="text-gray-400 text-sm">Exemplo de formato:</p>
            <div className="bg-gray-900 p-3 rounded-md text-xs text-gray-400 font-mono">
                <p>"Parafuso Sextavado, 1/4 pol.",100,0.50</p>
                <p>Arruela Lisa,100,0.15</p>
                <p className="mt-2 text-indigo-300"># Linhas de totais e impostos (opcional)</p>
                <p>total,68.50</p>
                <p>icms,3.50</p>
            </div>
            <textarea
                value={spreadsheetCsv}
                onChange={(e) => setSpreadsheetCsv(e.target.value)}
                placeholder="Cole os dados da sua planilha aqui..."
                className="w-full flex-grow h-64 md:h-auto bg-gray-900 border border-gray-600 rounded-md p-3 font-mono text-sm focus:ring-indigo-500 focus:border-indigo-500"
                required
            />
        </div>
      </div>

      {/* Submit Button */}
      <div className="text-center mt-8">
        <button type="submit" className="text-xl font-bold bg-indigo-600 text-white hover:bg-indigo-500 py-4 px-12 rounded-lg shadow-lg transform hover:scale-105 transition-all duration-300 ease-in-out">
          Conferir Agora
        </button>
        <p className="text-sm text-gray-500 mt-3">
            🔒 Seus dados são processados localmente e nunca saem do seu navegador.
        </p>
      </div>
    </form>
  );
};

export default DataInput;