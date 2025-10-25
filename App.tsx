
import React, { useState, useCallback } from 'react';
import { Invoice, SpreadsheetData, ComparisonResult } from './types';
import Header from './components/Header';
import Footer from './components/Footer';
import DataInput from './components/DataInput';
import ComparisonView from './components/ComparisonView';
import { compareData } from './services/comparisonService';

/**
 * Main App component that orchestrates the entire application.
 * It holds the state for invoice data, spreadsheet data, and the final comparison result.
 */
const App: React.FC = () => {
  // State to hold the final, structured comparison result.
  // It's null until the user runs a comparison.
  const [comparisonResult, setComparisonResult] = useState<ComparisonResult | null>(null);

  /**
   * Callback function to handle the comparison logic.
   * It receives invoice and spreadsheet data from the DataInput component,
   * processes it using the comparisonService, and updates the state.
   */
  const handleCompare = useCallback((invoiceData: Invoice, spreadsheetData: SpreadsheetData) => {
    // Perform the comparison using a dedicated service to keep logic separated.
    const result = compareData(invoiceData, spreadsheetData);
    setComparisonResult(result);
  }, []);

  /**
   * Resets the application state to allow for a new comparison.
   */
  const handleNewComparison = useCallback(() => {
    setComparisonResult(null);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-gray-900 text-gray-100 font-sans">
      <Header />
      <main className="flex-grow container mx-auto px-4 py-8">
        <div className="max-w-7xl mx-auto">
          {/* 
            Conditionally render either the data input forms or the comparison result view.
            This creates a simple two-step workflow for the user.
          */}
          {!comparisonResult ? (
            <DataInput onCompare={handleCompare} />
          ) : (
            <ComparisonView result={comparisonResult} onNewComparison={handleNewComparison} />
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default App;
