
import React, { useMemo } from 'react';
import { FilterSettings as IFilterSettings, PiiType, PII_LABELS } from '../types';
import { 
  Settings2, 
  Mail, 
  Phone, 
  User, 
  MapPin, 
  CreditCard, 
  Hash, 
  Globe, 
  Banknote, 
  Lock,
  FileBadge,
} from 'lucide-react';

interface Props {
  settings: IFilterSettings;
  onChange: (type: PiiType) => void;
  disabled: boolean;
  className?: string;
}

const getIcon = (type: PiiType) => {
  switch (type) {
    case PiiType.EMAIL: return <Mail className="w-4 h-4" />;
    case PiiType.PHONE: return <Phone className="w-4 h-4" />;
    case PiiType.NAME: return <User className="w-4 h-4" />;
    case PiiType.ADDRESS: return <MapPin className="w-4 h-4" />;
    case PiiType.ID_CARD: return <FileBadge className="w-4 h-4" />;
    case PiiType.CREDIT_CARD: return <CreditCard className="w-4 h-4" />;
    case PiiType.SSN: return <Hash className="w-4 h-4" />;
    case PiiType.PASSPORT: return <Globe className="w-4 h-4" />;
    case PiiType.FINANCIAL: return <Banknote className="w-4 h-4" />;
    case PiiType.OTHER: return <Lock className="w-4 h-4" />;
    default: return <Settings2 className="w-4 h-4" />;
  }
};

const GROUPS = [
  {
    id: 'identity',
    label: 'Identity',
    types: [PiiType.NAME, PiiType.SSN, PiiType.PASSPORT, PiiType.ID_CARD]
  },
  {
    id: 'contact',
    label: 'Contact',
    types: [PiiType.EMAIL, PiiType.PHONE, PiiType.ADDRESS]
  },
  {
    id: 'finance',
    label: 'Finance',
    types: [PiiType.CREDIT_CARD, PiiType.FINANCIAL]
  },
  {
    id: 'misc',
    label: 'Other',
    types: [PiiType.OTHER]
  }
];

export const FilterSettingsPanel: React.FC<Props> = ({ settings, onChange, disabled, className = '' }) => {
  
  const allSelected = useMemo(() => {
    return Object.values(settings).every(Boolean);
  }, [settings]);

  const toggleAll = () => {
    if (disabled) return;
    const newState = !allSelected;
    (Object.keys(settings) as PiiType[]).forEach(type => {
      if (settings[type] !== newState) {
        onChange(type);
      }
    });
  };

  return (
    <div className={`bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col h-full animate-fade-in ${className}`}>
      <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 shrink-0">
        <div className="flex items-center gap-2">
          <div className="bg-indigo-100 p-1.5 rounded-md">
            <Settings2 className="w-4 h-4 text-indigo-600" />
          </div>
          <h2 className="font-semibold text-slate-800 text-sm">Detection Rules</h2>
        </div>
        <button 
          onClick={toggleAll}
          disabled={disabled}
          className="text-[10px] font-semibold text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 px-2 py-1 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed uppercase tracking-wide"
        >
          {allSelected ? 'None' : 'All'}
        </button>
      </div>
      
      <div className="p-2 overflow-y-auto custom-scrollbar flex-1 min-h-0">
        <div className="space-y-4">
          {GROUPS.map((group) => (
            <div key={group.id}>
              <div className="px-2 mb-1.5 flex items-center gap-2">
                <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  {group.label}
                </h3>
                <div className="h-px bg-slate-100 flex-1"></div>
              </div>
              <div className="grid grid-cols-1 gap-0.5">
                {group.types.map((type) => (
                  <label 
                    key={type} 
                    className={`
                      relative flex items-center justify-between px-3 py-2 rounded-lg transition-all duration-200 ease-out cursor-pointer select-none group
                      ${settings[type] 
                        ? 'bg-indigo-50/40' 
                        : 'bg-transparent hover:bg-slate-50'
                      }
                      ${disabled ? 'opacity-60 cursor-not-allowed' : 'active:scale-[0.99]'}
                    `}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`
                        transition-colors duration-200
                        ${settings[type] ? 'text-indigo-600' : 'text-slate-400 group-hover:text-slate-500'}
                      `}>
                        {getIcon(type)}
                      </div>
                      <span className={`text-sm font-medium transition-colors ${settings[type] ? 'text-indigo-900' : 'text-slate-600'}`}>
                        {PII_LABELS[type]}
                      </span>
                    </div>

                    <div className="relative">
                      <input 
                        type="checkbox" 
                        className="peer sr-only"
                        checked={settings[type]} 
                        onChange={() => !disabled && onChange(type)} 
                        disabled={disabled}
                      />
                      <div className={`
                        w-4 h-4 border rounded transition-colors flex items-center justify-center
                        ${settings[type] 
                          ? 'bg-indigo-600 border-indigo-600' 
                          : 'bg-white border-slate-300 group-hover:border-slate-400'}
                      `}>
                        {settings[type] && (
                          <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
      
      <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 shrink-0">
        <div className="flex items-center justify-between text-xs text-slate-500">
           <span>Active Filters</span>
           <span className="font-bold bg-white px-1.5 py-0.5 rounded border border-slate-200 text-slate-700 shadow-sm">
             {Object.values(settings).filter(Boolean).length} / {Object.keys(settings).length}
           </span>
        </div>
      </div>
    </div>
  );
};
