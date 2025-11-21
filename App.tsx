
import React, { useState } from 'react';
import { Header } from './components/Header';
import { FilterSettingsPanel } from './components/FilterSettings';
import { ResultDisplay } from './components/ResultDisplay';
import { EmptyState } from './components/EmptyState';
import { HighlightTextarea } from './components/HighlightTextarea';
import { analyzeTextForPII } from './services/geminiService';
import { DEFAULT_SETTINGS, PiiType, AnalysisResult } from './types';
import { Sparkles, Eraser, AlertCircle, Loader2 } from 'lucide-react';

const App: React.FC = () => {
  const [input, setInput] = useState('');
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSettingChange = (type: PiiType) => {
    setSettings(prev => ({ ...prev, [type]: !prev[type] }));
  };

  const handleAnalyze = async () => {
    if (!input.trim()) return;
    
    setIsProcessing(true);
    setError(null);
    
    try {
      const entities = await analyzeTextForPII(input);
      setResult({
        originalText: input,
        entities: entities
      });
    } catch (err: any) {
      console.error("Analysis error:", err);
      
      let errorMessage = "Failed to analyze text. Please try again or check your connection.";
      
      if (err?.message) {
        if (err.message.includes("Region not supported") || err.message.includes("403")) {
          errorMessage = "Gemini API is not available in your region. Please check your network or use a VPN.";
        } else if (err.message.includes("API key")) {
            errorMessage = "Invalid or missing API Key. Please check your configuration.";
        } else {
             errorMessage = `Analysis failed: ${err.message}`;
        }
      }
      
      setError(errorMessage);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleClear = () => {
    setInput('');
    setResult(null);
    setError(null);
  };

  return (
    <div className="h-screen bg-slate-50 text-slate-900 font-sans flex flex-col overflow-hidden">
      <Header />

      {/* Main Container - constrained to viewport height minus header */}
      <main className="flex-1 w-full max-w-[1920px] mx-auto p-4 md:p-6 overflow-hidden h-[calc(100vh-64px)]">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-6 h-full min-h-0">
          
          {/* Sidebar - Settings (Fixed width, scrollable internally) */}
          <div className="md:col-span-3 lg:col-span-3 xl:col-span-2 flex flex-col gap-4 h-full min-h-0 overflow-hidden animate-slide-up" style={{ animationDelay: '0.1s' }}>
            <div className="bg-gradient-to-br from-indigo-600 to-blue-700 rounded-xl p-4 md:p-5 text-white shadow-lg shrink-0">
              <h2 className="text-sm md:text-base font-bold mb-1">How it works</h2>
              <p className="text-indigo-100 text-xs mb-2 leading-relaxed">
                AI scans for PII patterns. Toggle filters below to customize.
              </p>
              <div className="text-[10px] bg-white/10 p-1.5 rounded border border-white/10 flex items-center gap-2">
                 <span>🔒</span> Secure processing via Gemini 2.5
              </div>
            </div>
            
            <div className="flex-1 min-h-0 relative">
              <FilterSettingsPanel 
                settings={settings} 
                onChange={handleSettingChange} 
                disabled={isProcessing}
                className="absolute inset-0"
              />
            </div>
          </div>

          {/* Main Content Area */}
          <div className="md:col-span-9 lg:col-span-9 xl:col-span-10 grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6 h-full min-h-0 overflow-hidden">
            
            {/* Input Column */}
            <div className="flex flex-col h-full min-h-0 animate-slide-up" style={{ animationDelay: '0.2s' }}>
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col h-full overflow-hidden focus-within:ring-2 focus-within:ring-indigo-500/20 focus-within:border-indigo-400 transition-all duration-300">
                <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center shrink-0">
                  <label className="font-semibold text-slate-700 text-sm flex items-center gap-2">
                    Input Text
                  </label>
                  {input && (
                    <button 
                      onClick={handleClear}
                      className="text-slate-400 hover:text-red-500 transition-colors flex items-center gap-1 text-xs font-medium group"
                    >
                      <Eraser className="w-3 h-3 group-hover:rotate-12 transition-transform" /> Clear
                    </button>
                  )}
                </div>
                
                <div className="flex-1 relative bg-slate-50 bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:20px_20px] min-h-0">
                   <HighlightTextarea
                     value={input}
                     onChange={(e) => setInput(e.target.value)}
                     settings={settings}
                     placeholder="Paste contract, email, or customer chat logs here..."
                     className="animate-fade-in"
                   />
                </div>

                <div className="p-4 border-t border-slate-100 bg-slate-50 shrink-0">
                   <button
                    onClick={handleAnalyze}
                    disabled={isProcessing || !input.trim()}
                    className={`w-full py-3 px-4 rounded-lg flex items-center justify-center gap-2 font-semibold text-sm shadow-md transition-all duration-300 transform ${
                      isProcessing || !input.trim()
                        ? 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                        : 'bg-indigo-600 text-white hover:bg-indigo-700 hover:shadow-lg hover:-translate-y-0.5 active:scale-[0.98]'
                    }`}
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Analyzing...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        Analyze Text
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Output Column */}
            <div className="flex flex-col h-full min-h-0 animate-slide-up" style={{ animationDelay: '0.3s' }}>
              {error ? (
                 <div className="bg-red-50 border border-red-200 rounded-xl p-6 flex flex-col items-center justify-center text-center h-full animate-fade-in">
                   <AlertCircle className="w-10 h-10 text-red-500 mb-3" />
                   <h3 className="text-red-800 font-semibold">Analysis Failed</h3>
                   <p className="text-red-600 text-sm mt-1 max-w-md">{error}</p>
                 </div>
              ) : result ? (
                <ResultDisplay result={result} settings={settings} />
              ) : (
                <EmptyState />
              )}
            </div>

          </div>
        </div>
      </main>
    </div>
  );
};

export default App;
