import React, { useState, useEffect } from 'react';
import { X, Wand2, RefreshCw } from 'lucide-react';

interface PromptEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  originalPrompt: string;
  onConfirm: (newPrompt: string) => void;
  headline: string;
}

export const PromptEditModal: React.FC<PromptEditModalProps> = ({
  isOpen,
  onClose,
  originalPrompt,
  onConfirm,
  headline
}) => {
  const [promptText, setPromptText] = useState(originalPrompt);

  // Reset prompt when modal opens with new data
  useEffect(() => {
    setPromptText(originalPrompt);
  }, [originalPrompt, isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="bg-gray-50 px-6 py-4 border-b border-gray-200 flex justify-between items-center">
          <div>
            <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <Wand2 className="text-indigo-600" size={20} />
              تعديل موجه التوليد (Prompt Editor)
            </h3>
            <p className="text-xs text-gray-500 mt-1">للفكرة: {headline}</p>
          </div>
          <button 
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 hover:bg-gray-200 p-2 rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 flex-1 overflow-y-auto">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            وصف الصورة (Prompt) باللغة الإنجليزية
          </label>
          <p className="text-xs text-gray-500 mb-3 leading-relaxed">
            هذا هو النص الذي سيرسله النظام إلى محرك الرسم. يمكنك تعديله لإضافة تفاصيل، تغيير الألوان، أو تصحيح وصف المشهد.
          </p>
          <textarea
            value={promptText}
            onChange={(e) => setPromptText(e.target.value)}
            className="w-full h-64 p-4 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 font-mono text-sm leading-6 text-gray-800 bg-gray-50 resize-none"
            dir="ltr"
          />
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-gray-700 hover:bg-gray-200 font-medium transition-colors"
          >
            إلغاء
          </button>
          <button
            onClick={() => onConfirm(promptText)}
            className="px-6 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-md hover:shadow-lg transition-all flex items-center gap-2"
          >
            <RefreshCw size={16} />
            تأكيد وإعادة التوليد
          </button>
        </div>
      </div>
    </div>
  );
};