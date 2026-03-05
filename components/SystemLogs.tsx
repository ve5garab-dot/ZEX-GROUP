import React, { useEffect, useRef } from 'react';
import { Terminal, XCircle, CheckCircle2, Info, AlertTriangle } from 'lucide-react';
import { SystemLog } from '../types';

interface SystemLogsProps {
  logs: SystemLog[];
}

export const SystemLogs: React.FC<SystemLogsProps> = ({ logs }) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom on new log
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  const getIcon = (type: SystemLog['type']) => {
    switch (type) {
      case 'error': return <XCircle size={14} className="text-red-500" />;
      case 'success': return <CheckCircle2 size={14} className="text-green-500" />;
      case 'warning': return <AlertTriangle size={14} className="text-yellow-500" />;
      default: return <Info size={14} className="text-blue-400" />;
    }
  };

  const getColor = (type: SystemLog['type']) => {
    switch (type) {
      case 'error': return 'bg-red-950/30 border-red-900/50 text-red-200';
      case 'success': return 'bg-green-950/30 border-green-900/50 text-green-200';
      case 'warning': return 'bg-yellow-950/30 border-yellow-900/50 text-yellow-200';
      default: return 'bg-gray-800 border-gray-700 text-gray-300';
    }
  };

  return (
    <div className="bg-gray-950 rounded-xl border border-gray-800 shadow-2xl flex flex-col h-64 md:h-80 overflow-hidden mt-8">
      <div className="bg-gray-900 px-4 py-2 border-b border-gray-800 flex items-center justify-between">
        <h3 className="text-sm font-bold text-gray-400 flex items-center gap-2">
          <Terminal size={16} />
          أرشيف النظام (System Archive)
        </h3>
        <span className="text-xs text-gray-600 font-mono">{logs.length} events</span>
      </div>
      
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 space-y-2 font-mono text-xs custom-scrollbar"
      >
        {logs.length === 0 && (
          <div className="text-gray-600 text-center mt-10 italic">لا توجد سجلات بعد...</div>
        )}
        
        {logs.map((log) => (
          <div key={log.id} className={`p-2 rounded border flex flex-col gap-1 ${getColor(log.type)}`}>
            <div className="flex items-center gap-2">
              <span className="opacity-50 text-[10px] w-16 shrink-0">
                {log.timestamp.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute:'2-digit', second:'2-digit' })}
              </span>
              <span className="shrink-0">{getIcon(log.type)}</span>
              <span className="font-semibold">{log.message}</span>
            </div>
            
            {log.details && (
              <div className="mt-1 mr-8 p-2 bg-black/40 rounded border border-black/20 overflow-x-auto whitespace-pre-wrap text-[10px] text-opacity-80">
                {typeof log.details === 'object' ? JSON.stringify(log.details, null, 2) : log.details}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
