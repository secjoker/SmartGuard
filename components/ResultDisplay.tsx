
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { AnalysisResult, PiiType, PII_COLORS, PII_LABELS } from '../types';
import { Eye, EyeOff, Copy, Check, Download, FileJson, FileText } from 'lucide-react';

interface Props {
  result: AnalysisResult;
  settings: Record<PiiType, boolean>;
}

export const ResultDisplay: React.FC<Props> = ({ result, settings }) => {
  const [viewMode, setViewMode] = useState<'highlight' | 'redact'>('highlight');
  const [copied, setCopied] = useState(false);
  const [animateContent, setAnimateContent] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Trigger a subtle animation when result changes
  useEffect(() => {
    setAnimateContent(true);
    const timer = setTimeout(() => setAnimateContent(false), 500);
    return () => clearTimeout(timer);
  }, [result]);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowExportMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter entities based on user settings
  const activeEntities = useMemo(() => {
    return result.entities.filter(e => settings[e.type]);
  }, [result.entities, settings]);

  // Helper to generate redacted text
  const getPlainTextRedacted = () => {
     let text = result.originalText;
     // Sort by length descending to replace longer phrases first (avoids partial replacement issues)
     const sortedEntities = [...activeEntities].sort((a, b) => b.text.length - a.text.length);
     
     sortedEntities.forEach(entity => {
        // Using split/join for global replacement of that specific string
        text = text.split(entity.text).join(`[${entity.type}]`);
     });
     return text;
  };

  // Export Handlers
  const handleExportJSON = () => {
    const data = {
      metadata: {
        appName: "SmartGuard PII Filter",
        exportedAt: new Date().toISOString(),
        entityCount: activeEntities.length
      },
      content: {
        original: result.originalText,
        redacted: getPlainTextRedacted()
      },
      entities: activeEntities.map(e => ({
        type: e.type,
        label: PII_LABELS[e.type],
        text: e.text,
        confidence: e.confidence
      }))
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `smartguard-analysis-${new Date().getTime()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setShowExportMenu(false);
  };

  const handleExportCSV = () => {
    // Headers
    const headers = ['Type', 'Label', 'Matched Text', 'Confidence'];
    
    // Rows
    const rows = activeEntities.map(e => [
      e.type,
      PII_LABELS[e.type],
      `"${e.text.replace(/"/g, '""')}"`, // CSV escaping for quotes
      e.confidence.toFixed(2)
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(r => r.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `smartguard-entities-${new Date().getTime()}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setShowExportMenu(false);
  };

  // Function to construct the display content
  const content = useMemo(() => {
    if (activeEntities.length === 0) return result.originalText;

    // Create a map of text -> type for O(1) lookup
    const entityMap = new Map<string, PiiType>();
    activeEntities.forEach(e => entityMap.set(e.text, e.type));
    
    // Escape regex characters
    const escapeRegExp = (string: string) => string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    
    // Create one big regex
    const pattern = new RegExp(`(${activeEntities.map(e => escapeRegExp(e.text)).join('|')})`, 'g');
    
    const splitParts = result.originalText.split(pattern);
    
    return splitParts.map((part, index) => {
      const type = entityMap.get(part);
      
      if (type) {
        if (viewMode === 'redact') {
          return (
            <span key={index} className="inline-block bg-slate-200 text-slate-500 px-1.5 py-0.5 rounded text-xs font-mono mx-0.5 select-none animate-fade-in">
              [{type}]
            </span>
          );
        } else {
          return (
            <span 
              key={index} 
              className={`inline-block px-1 py-0.5 rounded mx-0.5 border text-sm font-medium transition-all duration-300 ${PII_COLORS[type]} hover:shadow-sm`}
              title={PII_LABELS[type]}
            >
              {part}
            </span>
          );
        }
      }
      return <span key={index}>{part}</span>;
    });
  }, [result.originalText, activeEntities, viewMode]);

  const handleCopy = () => {
    const textToCopy = viewMode === 'redact' ? getPlainTextRedacted() : result.originalText;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col h-full overflow-hidden animate-slide-up">
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-50/50 z-20 relative">
        <div className="flex bg-slate-200/80 rounded-lg p-1 shadow-inner">
          <button
            onClick={() => setViewMode('highlight')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-all duration-200 ${
              viewMode === 'highlight' 
                ? 'bg-white text-indigo-600 shadow-sm scale-100' 
                : 'text-slate-600 hover:text-slate-800 scale-95 hover:scale-100'
            }`}
          >
            <Eye className="w-4 h-4" />
            Highlight
          </button>
          <button
            onClick={() => setViewMode('redact')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-all duration-200 ${
              viewMode === 'redact' 
                ? 'bg-white text-indigo-600 shadow-sm scale-100' 
                : 'text-slate-600 hover:text-slate-800 scale-95 hover:scale-100'
            }`}
          >
            <EyeOff className="w-4 h-4" />
            Redact
          </button>
        </div>

        <div className="flex items-center gap-3">
           {/* Export Dropdown */}
           <div className="relative" ref={menuRef}>
             <button
               onClick={() => setShowExportMenu(!showExportMenu)}
               className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-all duration-200 border border-transparent ${
                 showExportMenu 
                   ? 'bg-indigo-50 text-indigo-700 border-indigo-100' 
                   : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
               }`}
             >
               <Download className="w-4 h-4" />
               Export
             </button>
             {showExportMenu && (
               <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-xl border border-slate-100 z-50 overflow-hidden animate-fade-in ring-1 ring-black/5">
                 <div className="px-3 py-2 border-b border-slate-50 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                   Download As
                 </div>
                 <button 
                   onClick={handleExportJSON}
                   className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 text-left transition-colors group"
                 >
                   <FileJson className="w-4 h-4 text-slate-400 group-hover:text-indigo-500" />
                   JSON Report
                 </button>
                 <button 
                   onClick={handleExportCSV}
                   className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 text-left transition-colors group"
                 >
                   <FileText className="w-4 h-4 text-slate-400 group-hover:text-indigo-500" />
                   CSV Entities
                 </button>
               </div>
             )}
           </div>

           <div className="h-5 w-px bg-slate-200"></div>

           <button
             onClick={handleCopy}
             className="flex items-center gap-1.5 text-slate-600 hover:text-indigo-600 text-sm font-medium transition-colors duration-200 group"
             title="Copy text to clipboard"
           >
             {copied ? <Check className="w-4 h-4 text-green-500 scale-110 transition-transform" /> : <Copy className="w-4 h-4 group-hover:scale-110 transition-transform" />}
             <span className={copied ? 'text-green-600' : ''}>{copied ? 'Copied!' : 'Copy'}</span>
           </button>
        </div>
      </div>

      <div className="flex-1 p-6 overflow-y-auto bg-white custom-scrollbar">
        <div className={`whitespace-pre-wrap leading-relaxed text-slate-700 text-base transition-opacity duration-300 ${animateContent ? 'opacity-0 animate-fade-in' : ''}`}>
            {content}
        </div>
      </div>
      
      <div className="px-4 py-3 bg-slate-50 border-t border-slate-100 text-xs text-slate-500 flex justify-between items-center z-10 relative">
        <span className="font-medium">Found {activeEntities.length} sensitive items</span>
        {activeEntities.length > 0 && (
           <div className="flex gap-2 flex-wrap justify-end">
             {Object.entries(
               activeEntities.reduce((acc, curr) => {
                 acc[curr.type] = (acc[curr.type] || 0) + 1;
                 return acc;
               }, {} as Record<string, number>)
             ).map(([type, count], idx) => (
               <span 
                 key={type} 
                 className="px-2 py-0.5 bg-slate-200 rounded-full text-slate-600 font-medium animate-fade-in"
                 style={{ animationDelay: `${idx * 100}ms` }}
               >
                 {count} {PII_LABELS[type as PiiType].split(' ')[0]}
               </span>
             ))}
           </div>
        )}
      </div>
    </div>
  );
};
