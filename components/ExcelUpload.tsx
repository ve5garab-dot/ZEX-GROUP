
import React, { useCallback } from 'react';
import { Upload, FileSpreadsheet } from 'lucide-react';
import * as XLSX from 'xlsx';

interface ExcelUploadProps {
  onDataLoaded: (rows: any[]) => void;
}

export const ExcelUpload: React.FC<ExcelUploadProps> = ({ onDataLoaded }) => {
  const handleFileChange = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const data = await file.arrayBuffer();
    const workbook = XLSX.read(data);
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const jsonData = XLSX.utils.sheet_to_json<any>(sheet);

    // No mapping here - just return raw data
    onDataLoaded(jsonData);
    e.target.value = ''; 
  }, [onDataLoaded]);

  return (
    <div className="w-full">
      <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 rounded-xl cursor-pointer bg-gray-50 hover:bg-indigo-50 hover:border-indigo-400 transition-all">
        <div className="flex flex-col items-center justify-center pt-5 pb-6">
          <FileSpreadsheet className="w-8 h-8 text-green-600 mb-2" />
          <p className="mb-1 text-sm text-gray-700 font-medium">رفع أي ملف Excel</p>
          <p className="text-xs text-gray-500">سيقوم الذكاء الاصطناعي بتحليل الأعمدة تلقائياً</p>
        </div>
        <input type="file" className="hidden" accept=".xlsx, .xls, .csv" onChange={handleFileChange} />
      </label>
    </div>
  );
};
