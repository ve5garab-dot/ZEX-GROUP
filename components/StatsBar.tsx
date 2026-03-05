import React from 'react';
import { DollarSign, Activity, AlertTriangle, CheckCircle, BarChart3 } from 'lucide-react';
import { CostStats } from '../types';

interface StatsBarProps {
  stats: CostStats;
}

export const StatsBar: React.FC<StatsBarProps> = ({ stats }) => {
  return (
    <div className="bg-gray-900 text-white rounded-xl p-4 shadow-lg border border-gray-700 grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
      
      {/* Total Cost */}
      <div className="flex items-center gap-3 border-l-0 md:border-l border-gray-700 pl-4">
        <div className="p-2 bg-green-500/20 rounded-lg text-green-400">
          <DollarSign size={20} />
        </div>
        <div>
          <p className="text-xs text-gray-400">التكلفة الإجمالية</p>
          <p className="text-lg font-bold font-mono">${stats.totalCost.toFixed(4)}</p>
        </div>
      </div>

      {/* Average Cost */}
      <div className="flex items-center gap-3 border-l-0 md:border-l border-gray-700 pl-4">
        <div className="p-2 bg-blue-500/20 rounded-lg text-blue-400">
          <BarChart3 size={20} />
        </div>
        <div>
          <p className="text-xs text-gray-400">متوسط التكلفة / تصميم</p>
          <p className="text-sm font-bold font-mono">${stats.avgCostPerImage.toFixed(4)}</p>
        </div>
      </div>

      {/* Success Rate */}
      <div className="flex items-center gap-3 border-l-0 md:border-l border-gray-700 pl-4">
        <div className="p-2 bg-indigo-500/20 rounded-lg text-indigo-400">
          <CheckCircle size={20} />
        </div>
        <div>
          <p className="text-xs text-gray-400">تم التوليد</p>
          <p className="text-lg font-bold font-mono">{stats.totalImages}</p>
        </div>
      </div>

      {/* Errors */}
      <div className="flex items-center gap-3 pl-4">
        <div className={`p-2 rounded-lg ${stats.totalErrors > 0 ? 'bg-red-500/20 text-red-400 animate-pulse' : 'bg-gray-700/20 text-gray-500'}`}>
          <AlertTriangle size={20} />
        </div>
        <div>
          <p className="text-xs text-gray-400">الأخطاء</p>
          <p className={`text-lg font-bold font-mono ${stats.totalErrors > 0 ? 'text-red-400' : 'text-gray-300'}`}>
            {stats.totalErrors}
          </p>
        </div>
      </div>

    </div>
  );
};
