
import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, FileSpreadsheet, Image as ImageIcon, Briefcase, CheckCircle, AlertCircle, Play, Download, Wand2, ShoppingBag, Pause, Square, PlayCircle, Users, MapPin, RotateCw, Edit3, Database, RefreshCw, Palmtree, Moon, Sun, Snowflake, Plane, Coffee, Bell, BellOff, Send } from 'lucide-react';
import { BrandInfo, ContentRow, GenerationStatus, UploadedImage, GeneratedResult, SystemLog, CostStats, SheetMapping } from './types';
import { ImageUpload } from './components/ImageUpload';
import { ExcelUpload } from './components/ExcelUpload';
import { StatsBar } from './components/StatsBar';
import { SystemLogs } from './components/SystemLogs';
import { PromptEditModal } from './components/PromptEditModal';
import { analyzeBrandAndProducts, generateRowPromptAndSelection, generateSocialImage, analyzeVisualDna, analyzeSheetSchema } from './services/geminiService';
import { telegramService } from './services/telegramService';
import JSZip from 'jszip';

const THEMES = [
  { id: 'ramadan', label: 'رمضاني', icon: <Moon size={14}/>, instruction: 'Ramadan theme: include crescents, lanterns (fanoos), warm Islamic patterns, and spiritual night lighting.' },
  { id: 'summer', label: 'صيفي', icon: <Sun size={14}/>, instruction: 'Summer theme: bright sunny lighting, beach elements, vibrant warm colors, and outdoor refreshing vibes.' },
  { id: 'winter', label: 'شتوي', icon: <Snowflake size={14}/>, instruction: 'Winter theme: cozy lighting, soft snow, cool tones, warm textures like wool, and indoor comfort.' },
  { id: 'spring', label: 'ربيعي', icon: <Palmtree size={14}/>, instruction: 'Spring theme: floral elements, blooming gardens, soft pastel colors, and natural bright daylight.' },
  { id: 'vacation', label: 'إجازة', icon: <Plane size={14}/>, instruction: 'Vacation/Travel theme: suitcases, tropical or scenic backgrounds, relaxed atmosphere, and adventure vibes.' },
  { id: 'eid', label: 'عيد', icon: <Sparkles size={14}/>, instruction: 'Eid theme: celebratory atmosphere, fireworks, traditional sweets, and festive luxury decorations.' }
];

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'config' | 'content'>('config');
  const [brandInfo, setBrandInfo] = useState<BrandInfo>({ name: '', contact: '', styleSummary: '' });
  const [isAnalyzingStyle, setIsAnalyzingStyle] = useState(false);
  const [isAnalyzingSheet, setIsAnalyzingSheet] = useState(false);
  
  const [excelRows, setExcelRows] = useState<any[]>([]);
  const [sheetMapping, setSheetMapping] = useState<SheetMapping | null>(null);
  const [results, setResults] = useState<GeneratedResult[]>([]);
  
  const [visualDna, setVisualDna] = useState<UploadedImage[]>([]); 
  const [productImages, setProductImages] = useState<UploadedImage[]>([]); 
  const [personaImages, setPersonaImages] = useState<UploadedImage[]>([]); 
  const [locationImages, setLocationImages] = useState<UploadedImage[]>([]); 
  const [logo, setLogo] = useState<UploadedImage[]>([]); 

  // New states for extra instructions
  const [selectedThemeId, setSelectedThemeId] = useState<string | null>(null);
  const [extraCustomInstructions, setExtraCustomInstructions] = useState("");
  const [isTelegramEnabled, setIsTelegramEnabled] = useState(true);
  
  const [status, setStatus] = useState<GenerationStatus>(GenerationStatus.IDLE);
  const [progress, setProgress] = useState<{current: number, total: number}>({ current: 0, total: 0 });
  const [statusMessage, setStatusMessage] = useState("");
  const [logs, setLogs] = useState<SystemLog[]>([]);
  const [stats, setStats] = useState<CostStats>({ totalCost: 0, avgCostPerImage: 0, totalImages: 0, totalErrors: 0 });

  const isPausedRef = useRef(false);
  const shouldStopRef = useRef(false);
  const [isPaused, setIsPaused] = useState(false);

  const addLog = (type: SystemLog['type'], message: string, details?: any) => {
    setLogs(prev => [...prev, { id: Math.random().toString(36).substr(2, 9), timestamp: new Date(), type, message, details }]);
    if (type === 'error') setStats(prev => ({ ...prev, totalErrors: prev.totalErrors + 1 }));
  };

  const handleExcelLoaded = async (rows: any[]) => {
    setExcelRows(rows);
    setIsAnalyzingSheet(true);
    addLog('info', 'جاري تحليل هيكل البيانات في ملف الـ Excel...');
    try {
      const mapping = await analyzeSheetSchema(rows);
      setSheetMapping(mapping);
      addLog('success', `تم تحليل الملف. النشاط المتوقع: ${mapping.businessTypeInferred}`, mapping);
    } catch (e) {
      addLog('error', 'فشل تحليل هيكل الملف.');
    } finally {
      setIsAnalyzingSheet(false);
    }
  };

  const handleVisualDnaChange = async (images: UploadedImage[]) => {
    setVisualDna(images);
    if (images.length > 0 && process.env.API_KEY) {
      setIsAnalyzingStyle(true);
      try {
        const result = await analyzeVisualDna(images);
        setBrandInfo(prev => ({ ...prev, ...result }));
        addLog('success', 'تم تحديث الهوية البصرية.');
      } catch (err) { addLog('error', 'فشل تحليل الهوية.'); }
      finally { setIsAnalyzingStyle(false); }
    }
  };

  const handleBulkGenerate = async () => {
    if (!excelRows.length || !sheetMapping) return alert("يرجى رفع ملف Excel أولاً.");
    
    shouldStopRef.current = false;
    isPausedRef.current = false;
    setIsPaused(false);
    setResults([]);
    
    setStatus(GenerationStatus.ANALYZING_BRAND);
    addLog('info', 'بدء جلسة التوليد الديناميكي.');

    if (isTelegramEnabled) {
      telegramService.sendMessage(`🚀 <b>بدء جلسة توليد جديدة</b>\n🏢 العلامة: ${brandInfo.name || 'غير محدد'}\n📊 عدد الصفوف: ${excelRows.length}`);
    }

    try {
      const analysisResult = await analyzeBrandAndProducts(
        brandInfo, visualDna, productImages, logo[0], 
        excelRows.slice(0, 5).map(r => JSON.stringify(r))
      );
      
      setStatus(GenerationStatus.PROCESSING_ROWS);
      setProgress({ current: 0, total: excelRows.length });

      const themeInstruction = THEMES.find(t => t.id === selectedThemeId)?.instruction || "";
      const fullExtraInstructions = `${themeInstruction} ${extraCustomInstructions}`.trim();

      let successCount = 0;
      let errorCount = 0;

      for (let i = 0; i < excelRows.length; i++) {
        if (shouldStopRef.current) break;
        while (isPausedRef.current) await new Promise(r => setTimeout(r, 500));
        
        const row = excelRows[i];
        const selection = await generateRowPromptAndSelection(
          row, sheetMapping, analysisResult.styleGuide, analysisResult.layoutRules,
          analysisResult.productCatalog, brandInfo, analysisResult.businessContext,
          fullExtraInstructions
        );

        const genResult = await generateSocialImage(
          selection.prompt, productImages, selection.selectedProductIndex, 
          logo[0], personaImages, locationImages, visualDna
        );

        const result: GeneratedResult = {
          rowId: i + 1,
          headline: String(row[sheetMapping.headlineColumn] || 'Row ' + (i+1)),
          prompt: selection.prompt,
          generatedImage: genResult.imageBase64,
          status: genResult.imageBase64 ? 'success' : 'error',
          errorMessage: genResult.error
        };
        
        setResults(prev => [...prev, result]);
        if (genResult.imageBase64) {
          successCount++;
          setStats(prev => ({ ...prev, totalImages: prev.totalImages + 1 }));
        } else {
          errorCount++;
        }
        setProgress({ current: i + 1, total: excelRows.length });
      }

      if (isTelegramEnabled) {
        const report = `✅ <b>اكتملت العملية</b>\n📈 الإجمالي: ${excelRows.length}\n✨ ناجح: ${successCount}\n❌ فشل: ${errorCount}\n🏢 العلامة: ${brandInfo.name}`;
        await telegramService.sendMessage(report);
        
        const lastSuccess = [...results].reverse().find(r => r.status === 'success');
        if (lastSuccess?.generatedImage) {
           await telegramService.sendPhoto(lastSuccess.generatedImage, `آخر تصميم تم توليده للعلامة: ${brandInfo.name}\n${lastSuccess.headline}`);
        }
      }

      setStatus(GenerationStatus.SUCCESS);
    } catch (e) { 
      setStatus(GenerationStatus.ERROR); 
      if (isTelegramEnabled) {
        telegramService.sendMessage(`🚨 <b>فشل النظام!</b>\nحدث خطأ أثناء المعالجة: ${e instanceof Error ? e.message : 'خطأ غير معروف'}`);
      }
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans" dir="rtl">
      <header className="bg-white border-b h-16 flex items-center px-8 justify-between sticky top-0 z-40 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center text-white"><Sparkles size={20} /></div>
          <h1 className="text-xl font-bold">المصمم الإبداعي الآلي <span className="text-[10px] bg-indigo-100 text-indigo-600 px-2 py-0.5 rounded-full mr-2">V2 - Dynamic</span></h1>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-8">
        <StatsBar stats={stats} />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-6">
            <div className="flex p-1 bg-gray-200/50 rounded-xl">
              <button onClick={() => setActiveTab('config')} className={`flex-1 py-2 rounded-lg text-sm font-medium ${activeTab === 'config' ? 'bg-white shadow-sm text-indigo-600' : 'text-gray-500'}`}>الأصول</button>
              <button onClick={() => setActiveTab('content')} className={`flex-1 py-2 rounded-lg text-sm font-medium ${activeTab === 'content' ? 'bg-white shadow-sm text-indigo-600' : 'text-gray-500'}`}>البيانات</button>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border p-6 space-y-6">
              {activeTab === 'config' ? (
                <div className="space-y-6">
                  <section>
                    <div className="flex justify-between items-center mb-2">
                       <label className="text-sm font-bold">اسم العلامة</label>
                       <button 
                        onClick={() => setIsTelegramEnabled(!isTelegramEnabled)}
                        className={`flex items-center gap-2 px-2 py-1 rounded text-[10px] font-bold transition-all ${isTelegramEnabled ? 'bg-indigo-100 text-indigo-600' : 'bg-gray-100 text-gray-400'}`}
                        title="تفعيل/تعطيل تقارير تيلجرام"
                       >
                         {isTelegramEnabled ? <Bell size={12}/> : <BellOff size={12}/>}
                         إشعارات تيلجرام
                       </button>
                    </div>
                    <input type="text" value={brandInfo.name} onChange={e => setBrandInfo({...brandInfo, name: e.target.value})} className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-indigo-500 outline-none" />
                    <label className="block text-sm font-bold mt-4 mb-2">بيانات الاتصال (ستظهر في الفوتر)</label>
                    <input type="text" value={brandInfo.contact} onChange={e => setBrandInfo({...brandInfo, contact: e.target.value})} className="w-full border rounded-lg p-2 focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="هاتف، انستجرام، إلخ..." />
                  </section>
                  
                  <section className="bg-gray-50 p-4 rounded-xl border border-gray-100">
                    <h4 className="text-sm font-bold mb-3 flex items-center gap-2"><Palmtree size={16} className="text-indigo-600"/> التوجه الموسمي والثيم</h4>
                    <div className="flex flex-wrap gap-2 mb-4">
                      {THEMES.map(theme => (
                        <button
                          key={theme.id}
                          onClick={() => setSelectedThemeId(selectedThemeId === theme.id ? null : theme.id)}
                          className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium transition-all border ${
                            selectedThemeId === theme.id 
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-md' 
                            : 'bg-white text-gray-600 border-gray-200 hover:border-indigo-400'
                          }`}
                        >
                          {theme.icon}
                          {theme.label}
                        </button>
                      ))}
                    </div>
                    <label className="block text-[11px] font-bold text-gray-500 mb-1">تعليمات إضافية مخصصة</label>
                    <textarea 
                      value={extraCustomInstructions}
                      onChange={e => setExtraCustomInstructions(e.target.value)}
                      className="w-full h-20 border rounded-lg p-2 text-xs focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
                      placeholder="مثلاً: اجعل الألوان هادئة، أضف عناصر طبيعية، إلخ..."
                    />
                  </section>

                  <ImageUpload label="صور النمط (Style Guide)" images={visualDna} onImagesChange={handleVisualDnaChange} multiple description="ارفع تصاميم سابقة ليتعلم النظام ذوقك" />
                  <ImageUpload label="المنتجات" images={productImages} onImagesChange={setProductImages} multiple />
                  <ImageUpload label="الشعار" images={logo} onImagesChange={setLogo} />
                </div>
              ) : (
                <div className="space-y-6">
                  <ExcelUpload onDataLoaded={handleExcelLoaded} />
                  {isAnalyzingSheet && <div className="animate-pulse text-indigo-600 text-sm flex items-center gap-2"><RefreshCw className="animate-spin" size={14}/> جاري تحليل البيانات...</div>}
                  {sheetMapping && (
                    <div className="bg-indigo-50 p-4 rounded-xl border border-indigo-100 space-y-2">
                      <div className="flex items-center gap-2 text-indigo-900 font-bold text-sm"><Database size={16}/> تم تحليل هيكل البيانات</div>
                      <div className="text-xs text-indigo-700">
                        <div>العنوان الرئيسي: <span className="font-mono bg-white px-1 rounded">{sheetMapping.headlineColumn}</span></div>
                        <div>وصف الصورة: <span className="font-mono bg-white px-1 rounded">{sheetMapping.visualColumn}</span></div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <button onClick={handleBulkGenerate} disabled={!sheetMapping} className="w-full py-4 bg-indigo-600 text-white rounded-xl font-bold shadow-lg disabled:opacity-50 hover:bg-indigo-700 transition-all flex items-center justify-center gap-3">
              <Play fill="currentColor" size={20}/> بدء العمل الذكي ({excelRows.length})
            </button>
          </div>

          <div className="lg:col-span-7">
            <div className="bg-gray-950 rounded-2xl shadow-2xl flex flex-col h-[700px] border border-gray-800 overflow-hidden">
              <div className="p-4 border-b border-gray-800 flex justify-between items-center bg-gray-900">
                <h3 className="text-white font-bold flex items-center gap-2"><ImageIcon className="text-indigo-400" size={18}/> مخرجات التصميم</h3>
                {results.length > 0 && <span className="text-xs text-indigo-400 bg-indigo-400/10 px-2 py-1 rounded-full">{results.length} تصاميم</span>}
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
                {results.length === 0 && (
                  <div className="h-full flex flex-col items-center justify-center text-gray-600 space-y-4">
                    <Wand2 size={48} className="opacity-20"/>
                    <p className="text-sm">لم يتم توليد أي تصاميم بعد. ابدأ برفع البيانات.</p>
                  </div>
                )}
                {results.map((res, i) => (
                  <div key={i} className="bg-gray-900/50 rounded-xl border border-gray-800 p-4 flex gap-4 hover:border-gray-700 transition-all">
                    <div className="w-32 h-32 bg-black rounded-lg shrink-0 overflow-hidden border border-gray-700 shadow-inner group relative">
                      {res.generatedImage ? (
                        <>
                          <img src={res.generatedImage} className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                             <a href={res.generatedImage} download className="p-2 bg-white rounded-full text-gray-900 shadow-lg"><Download size={16}/></a>
                          </div>
                        </>
                      ) : <div className="w-full h-full flex items-center justify-center text-gray-800 animate-pulse"><ImageIcon/></div>}
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col justify-center">
                      <div className="text-indigo-400 font-bold text-sm truncate">{res.headline}</div>
                      <div className="text-[10px] text-gray-500 mt-2 font-mono line-clamp-3 leading-relaxed">{res.prompt}</div>
                      {res.status === 'error' && <div className="text-[10px] text-red-400 mt-2 flex items-center gap-1"><AlertCircle size={10}/> {res.errorMessage}</div>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
        <SystemLogs logs={logs} />
      </main>
    </div>
  );
};

export default App;
