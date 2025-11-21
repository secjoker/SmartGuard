
import React from 'react';
import { ScanSearch } from 'lucide-react';

export const EmptyState: React.FC = () => {
  return (
    <div className="h-full min-h-[300px] bg-slate-50/50 rounded-xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center p-8 text-center transition-colors hover:bg-slate-100/50 hover:border-slate-300/80 group">
      <div className="bg-white p-4 rounded-full shadow-sm mb-4 group-hover:scale-110 transition-transform duration-300">
        <ScanSearch className="w-8 h-8 text-indigo-300 group-hover:text-indigo-400 transition-colors" />
      </div>
      <h3 className="text-lg font-semibold text-slate-700 mb-2">Ready to Analyze</h3>
      <p className="text-slate-500 max-w-xs">
        Paste your text on the left and click "Analyze" to detect sensitive information like emails, phone numbers, and IDs.
      </p>
    </div>
  );
};
