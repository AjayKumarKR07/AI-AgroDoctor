import React, { useState, useEffect } from 'react';
import InputSection from './components/InputSection';
import ResultSection from './components/ResultSection';
import Dashboard from './components/Dashboard';
import { analyzePlant, getSession, saveSession, saveToHistory, clearSession, updateHistoryRecord } from './services/geminiService';
import { DiagnosisResponse, ChatMessage, DiagnosisRecord } from './types';
import { Sprout, Home, ChevronRight } from 'lucide-react';

type ViewMode = 'dashboard' | 'workspace';

function App() {
  const [view, setView] = useState<ViewMode>('dashboard');
  
  // -- Session State --
  const [diagnosis, setDiagnosis] = useState<DiagnosisResponse | null>(() => {
    const session = getSession();
    return session?.diagnosis || null;
  });
  
  const [imageBase64, setImageBase64] = useState<string | null>(() => {
    const session = getSession();
    return session?.imageBase64 || null;
  });

  const [chatHistory, setChatHistory] = useState<ChatMessage[]>(() => {
    const session = getSession();
    return session?.chatHistory || [];
  });

  // Track the ID of the current diagnosis in history to allow updating chat
  const [currentRecordId, setCurrentRecordId] = useState<string | null>(() => {
    const session = getSession();
    return session?.currentRecordId || null;
  });

  const [isLoading, setIsLoading] = useState(false);

  // Parse share link on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const shareData = params.get('share');
    if (shareData) {
        try {
            // Decode share data (Base64 -> JSON)
            const jsonStr = decodeURIComponent(escape(window.atob(shareData)));
            const sharedDiagnosis = JSON.parse(jsonStr) as DiagnosisResponse;
            
            setDiagnosis(sharedDiagnosis);
            setImageBase64(null); // Shared links usually don't carry the large image payload
            setChatHistory([]);
            setView('workspace');
            
            // Clean URL to avoid re-parsing on refresh if user wants to go back
            window.history.replaceState({}, '', window.location.pathname);
        } catch (e) {
            console.error("Failed to parse share data", e);
        }
    } else if (diagnosis) {
        // Only if not loading from share, check if we should be in workspace
        setView('workspace');
    }
  }, []);

  // Save active session (refresh persistence)
  useEffect(() => {
    saveSession({
      diagnosis,
      imageBase64,
      chatHistory,
      currentRecordId
    });
  }, [diagnosis, imageBase64, chatHistory, currentRecordId]);

  // Save chat to permanent history whenever it changes
  useEffect(() => {
    if (currentRecordId && chatHistory.length > 0) {
        updateHistoryRecord(currentRecordId, { chatHistory });
    }
  }, [chatHistory, currentRecordId]);

  const handleAnalysis = async (img: string, text: string) => {
    setIsLoading(true);
    // Ensure img has prefix for display, but strip for API if needed
    const fullImageStr = img.startsWith('data:') ? img : `data:image/jpeg;base64,${img}`;
    
    setImageBase64(fullImageStr);
    setChatHistory([]); 
    setDiagnosis(null); // Clear previous diagnosis while loading
    setCurrentRecordId(null);
    
    try {
        // Strip header for API call
        const rawBase64 = fullImageStr.split(',')[1];
        const result = await analyzePlant(rawBase64, text);
        setDiagnosis(result);
        
        // Save to history immediately
        const record = saveToHistory({
            diagnosis: result,
            imageBase64: fullImageStr,
            description: text,
            chatHistory: []
        });
        setCurrentRecordId(record.id);

    } catch (error) {
      alert("Failed to analyze the plant. Please check your internet or try a different image.");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setDiagnosis(null);
    setImageBase64(null);
    setChatHistory([]);
    setCurrentRecordId(null);
    clearSession();
    setView('dashboard');
  };

  const handleStartNew = () => {
      setDiagnosis(null);
      setImageBase64(null);
      setChatHistory([]);
      setCurrentRecordId(null);
      clearSession();
      setView('workspace');
  }

  const handleLoadRecord = (record: DiagnosisRecord) => {
      setDiagnosis(record.diagnosis);
      setImageBase64(record.imageBase64);
      setChatHistory(record.chatHistory || []); // Restore chat if exists
      setCurrentRecordId(record.id); 
      setView('workspace');
  }

  // Enhanced 3D Vibrant Background
  const ColorfulBackground = () => (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-slate-50">
        <style>{`
            @keyframes blob {
                0% { transform: translate(0px, 0px) scale(1); }
                33% { transform: translate(30px, -50px) scale(1.1); }
                66% { transform: translate(-20px, 20px) scale(0.9); }
                100% { transform: translate(0px, 0px) scale(1); }
            }
            .animate-blob {
                animation: blob 10s infinite;
            }
            .animation-delay-2000 {
                animation-delay: 2s;
            }
            .animation-delay-4000 {
                animation-delay: 4s;
            }
        `}</style>

        {/* Dynamic Gradient Mesh Base */}
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-50 via-white to-emerald-50 opacity-80"></div>

        {/* 3D Floating Orbs - Vibrant & Moving */}
        <div className="absolute top-0 -left-10 w-[35rem] h-[35rem] bg-purple-300 rounded-full mix-blend-multiply filter blur-3xl opacity-40 animate-blob"></div>
        <div className="absolute top-0 -right-10 w-[35rem] h-[35rem] bg-yellow-300 rounded-full mix-blend-multiply filter blur-3xl opacity-40 animate-blob animation-delay-2000"></div>
        <div className="absolute -bottom-20 left-20 w-[40rem] h-[40rem] bg-pink-300 rounded-full mix-blend-multiply filter blur-3xl opacity-40 animate-blob animation-delay-4000"></div>
        <div className="absolute -bottom-20 right-10 w-[35rem] h-[35rem] bg-emerald-300 rounded-full mix-blend-multiply filter blur-3xl opacity-40 animate-blob animation-delay-2000"></div>

        {/* Glass Overlay for Depth & Texture */}
        <div className="absolute inset-0 bg-white/30 backdrop-blur-[1px]"></div>
        <div className="absolute inset-0 opacity-[0.03] bg-[url('https://grainy-gradients.vercel.app/noise.svg')] bg-repeat"></div>
    </div>
  );

  if (view === 'dashboard') {
      return (
        <div className="h-screen w-full overflow-hidden font-sans selection:bg-indigo-100 selection:text-indigo-900 animate-[fadeIn_0.5s_ease-out] relative">
             <ColorfulBackground />
             <div className="relative z-10 h-full">
                <Dashboard onNewScan={handleStartNew} onLoadRecord={handleLoadRecord} />
             </div>
        </div>
      );
  }

  return (
    <div className="flex flex-col h-screen w-full overflow-hidden font-sans selection:bg-indigo-100 selection:text-indigo-900 relative">
      
      <ColorfulBackground />

      {/* Global Workspace Header */}
      <header className="bg-white/60 backdrop-blur-xl border-b border-white/40 h-16 flex-shrink-0 flex items-center px-4 md:px-6 z-30 justify-between shadow-sm relative transition-all duration-300">
         <button 
           onClick={handleReset} 
           className="flex items-center gap-3 bg-gradient-to-r from-emerald-600 via-teal-500 to-cyan-500 text-white py-2 pl-2 pr-6 rounded-full shadow-lg shadow-emerald-500/30 hover:shadow-xl hover:shadow-cyan-400/40 hover:scale-[1.02] transition-all duration-300 group cursor-pointer border border-white/20"
         >
            <div className="bg-white/25 p-2.5 rounded-full backdrop-blur-sm group-hover:bg-white/40 transition-colors">
               <Sprout size={20} className="text-white fill-white/20" />
            </div>
            <div className="flex flex-col items-start">
               <span className="text-lg font-black tracking-tight leading-none drop-shadow-sm">AI AgroDoctor</span>
            </div>
            <ChevronRight size={18} strokeWidth={3} className="text-white/80 opacity-70 group-hover:opacity-100 group-hover:translate-x-1 transition-all duration-300 ml-1" />
         </button>
         
         <button onClick={handleReset} className="hidden md:flex items-center gap-2 text-stone-600 hover:text-indigo-600 text-sm font-bold bg-white/50 border border-white/60 px-4 py-2 rounded-xl hover:bg-white/80 transition-all shadow-sm hover:shadow-md backdrop-blur-md">
            <Home size={16} /> <span className="pt-0.5">Dashboard</span>
         </button>
      </header>

      <div className="flex-1 flex flex-col md:flex-row overflow-hidden relative z-10">
        {/* Left Panel: Input */}
        <div 
            className={`
                w-full md:w-[420px] lg:w-[480px] flex-shrink-0 h-full z-20 
                transition-all duration-500 ease-[cubic-bezier(0.25,0.1,0.25,1)] relative
                ${diagnosis ? 'hidden md:block translate-x-0' : 'block translate-x-0'}
            `}
        >
            <InputSection 
                onAnalyze={handleAnalysis} 
                isLoading={isLoading} 
                initialImage={imageBase64}
                onBack={handleReset}
            />
        </div>

        {/* Right Panel: Results */}
        <div className={`flex-1 h-full relative z-10 transition-opacity duration-500 ${!diagnosis ? 'hidden md:block' : 'block'}`}>
            {diagnosis && (
                <button 
                    onClick={() => setDiagnosis(null)} // On mobile, just go back to input view, don't leave workspace
                    className="md:hidden absolute top-4 left-4 z-50 bg-white/90 backdrop-blur-md py-2.5 px-5 rounded-full shadow-lg shadow-stone-200/50 text-stone-600 font-bold text-xs flex items-center gap-2 border border-stone-100 active:scale-95 transition-transform"
                >
                    <span className="text-lg leading-none pb-0.5">←</span> Back to Scan
                </button>
            )}
            
            {/* Empty State Background Helper for Desktop */}
            {!diagnosis && (
                <div className="hidden md:flex absolute inset-0 items-center justify-center pointer-events-none">
                    {/* The global background shows through here */}
                </div>
            )}

            <ResultSection 
            diagnosis={diagnosis} 
            imageBase64={imageBase64} 
            chatHistory={chatHistory}
            onChatUpdate={setChatHistory}
            />
        </div>
      </div>
    </div>
  );
}

export default App;