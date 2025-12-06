import React, { useState, useEffect, useRef } from 'react';
import { DiagnosisResponse, Tab, ChatMessage } from '../types';
import { AlertTriangle, CheckCircle, Leaf, Shield, Volume2, Sparkles, Send, Loader2, Share2, Sprout, User, AlertOctagon, Info, Calendar, Check, Link as LinkIcon, ZoomIn, ChevronRight, Pill, FlaskConical, Coins, Flower2 } from 'lucide-react';
import { generateSpeech, simplifyExplanation, getChatResponse } from '../services/geminiService';

interface ResultSectionProps {
  diagnosis: DiagnosisResponse | null;
  imageBase64: string | null;
  chatHistory: ChatMessage[];
  onChatUpdate: (history: ChatMessage[]) => void;
}

const ResultSection: React.FC<ResultSectionProps> = ({ diagnosis, imageBase64, chatHistory, onChatUpdate }) => {
  const [activeTab, setActiveTab] = useState<Tab>(Tab.DIAGNOSIS);
  const [simpleText, setSimpleText] = useState<string | null>(null);
  const [loadingSimple, setLoadingSimple] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [copied, setCopied] = useState(false);
  
  const [chatInput, setChatInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory, isChatLoading]);

  if (!diagnosis) {
    return (
      <div className="h-full flex flex-col items-center justify-center bg-transparent text-stone-400 p-8 text-center">
        <div className="w-24 h-24 bg-white/40 backdrop-blur-sm rounded-full flex items-center justify-center mb-6 shadow-sm border border-white/50">
            <Leaf size={40} className="text-stone-300" />
        </div>
        <h3 className="text-2xl font-bold text-stone-600 mb-2">Ready to Help</h3>
        <p className="max-w-md mx-auto text-stone-500">Upload a photo and describe the issue to get an instant diagnosis and treatment plan.</p>
      </div>
    );
  }

  const handleSpeech = async (text: string) => {
    if (isPlaying) return;
    setIsPlaying(true);
    const buffer = await generateSpeech(text);
    if (buffer) {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.onended = () => setIsPlaying(false);
      source.start(0);
    } else {
      setIsPlaying(false);
    }
  };

  const handleSimplify = async () => {
    if (simpleText) {
      setActiveTab(Tab.SIMPLE);
      return;
    }
    setLoadingSimple(true);
    const text = await simplifyExplanation(diagnosis);
    setSimpleText(text);
    setLoadingSimple(false);
    setActiveTab(Tab.SIMPLE);
  };

  const handleShare = async () => {
    // Serialize diagnosis text data for sharing
    const shareDataObj = {
        issue: diagnosis.issue,
        confidence: diagnosis.confidence,
        reasoning: diagnosis.reasoning,
        immediateSteps: diagnosis.immediateSteps,
        treatmentPlan: diagnosis.treatmentPlan,
        organicOptions: diagnosis.organicOptions,
        lowCostOptions: diagnosis.lowCostOptions,
        chemicalOptions: diagnosis.chemicalOptions,
        prevention: diagnosis.prevention
    };

    const jsonStr = JSON.stringify(shareDataObj);
    // Base64 encode handling unicode characters
    const encoded = btoa(unescape(encodeURIComponent(jsonStr)));
    const link = `${window.location.origin}${window.location.pathname}?share=${encoded}`;
    
    // Create a detailed summary text
    const shareText = `🌱 AI AgroDoctor Diagnosis
    
🚨 Issue: ${diagnosis.issue || 'Unknown Issue'}
📊 Confidence: ${diagnosis.confidence || 'N/A'} Match

💡 Why: ${diagnosis.reasoning || 'No details'}

⚡ Immediate Action: ${diagnosis.immediateSteps?.[0] || 'Check full report'}

💊 Recommended Treatment: ${diagnosis.organicOptions?.[0] || 'See options'}

📲 View full report & treatment plan: ${link}`;

    if (navigator.share) {
        try { 
            await navigator.share({ 
                title: `AgroDoctor: ${diagnosis.issue}`, 
                text: shareText,
                url: link 
            }); 
        } catch (e) {
            // Share cancelled or failed
            console.log("Share skipped", e);
        }
    } else {
        try { 
            await navigator.clipboard.writeText(shareText); 
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch (e) {
            alert("Could not copy to clipboard.");
        }
    }
  };

  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const newHistory = [...chatHistory, { role: 'user', text: chatInput } as ChatMessage];
    onChatUpdate(newHistory);
    setChatInput('');
    setIsChatLoading(true);

    const apiHistory = [
      { role: "user", parts: [{ text: `I have uploaded an image. You diagnosed it as: ${JSON.stringify(diagnosis)}` }] },
      { role: "model", parts: [{ text: "Understood. I am ready to answer follow-up questions." }] },
      ...newHistory.map(m => ({ role: m.role, parts: [{ text: m.text }] }))
    ];

    const responseText = await getChatResponse(apiHistory, chatInput);
    onChatUpdate([...newHistory, { role: 'model', text: responseText }]);
    setIsChatLoading(false);
  };

  const tabs = [
    { id: Tab.DIAGNOSIS, icon: Info, activeColor: 'text-blue-600', activeBg: 'text-blue-500' },
    { id: Tab.TREATMENT, icon: CheckCircle, activeColor: 'text-emerald-600', activeBg: 'text-emerald-500' },
    { id: Tab.PREVENTION, icon: Shield, activeColor: 'text-violet-600', activeBg: 'text-violet-500' },
    { id: Tab.SIMPLE, icon: Sparkles, activeColor: 'text-amber-600', activeBg: 'text-amber-500' },
  ];

  return (
    <div className="h-full flex flex-col bg-white/40 backdrop-blur-xl overflow-hidden font-sans">
      {/* Header */}
      <div className="bg-white/80 backdrop-blur-md p-6 shadow-sm z-20 border-b border-white/50">
        <div className="flex justify-between items-start mb-6">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h2 className="text-3xl font-black text-stone-900 tracking-tight">{diagnosis.issue}</h2>
              <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider shadow-sm ${
                diagnosis.confidence === 'High' ? 'bg-emerald-100 text-emerald-700' : 
                diagnosis.confidence === 'Medium' ? 'bg-amber-100 text-amber-700' : 
                'bg-rose-100 text-rose-700'
              }`}>
                {diagnosis.confidence} Match
              </span>
            </div>
            <p className="text-stone-500 text-sm line-clamp-1 max-w-xl">{diagnosis.reasoning}</p>
          </div>
          <div className="flex gap-2">
            <button 
                onClick={handleShare} 
                className={`p-3 rounded-xl transition-all duration-300 border flex items-center gap-2 ${
                    copied 
                    ? 'bg-emerald-100 text-emerald-700 border-emerald-200' 
                    : 'bg-white text-stone-600 hover:bg-stone-50 border-stone-200'
                }`}
                title="Share Diagnosis"
            >
              {copied ? <Check size={18} /> : <Share2 size={18} />}
              {copied && <span className="text-xs font-bold pr-1">Copied</span>}
            </button>
            <button 
              onClick={() => handleSpeech(`Diagnosis: ${diagnosis.issue}. ${activeTab === Tab.SIMPLE && simpleText ? simpleText : diagnosis.reasoning}`)}
              className="p-3 bg-indigo-50 text-indigo-600 rounded-xl hover:bg-indigo-100 transition-colors border border-indigo-100"
              disabled={isPlaying}
              title="Read Aloud"
            >
              {isPlaying ? <Loader2 size={18} className="animate-spin" /> : <Volume2 size={18} />}
            </button>
          </div>
        </div>

        {/* Modern Pill Tabs with Colorful Active States */}
        <div className="flex bg-stone-100/50 p-1.5 rounded-2xl w-fit backdrop-blur-sm">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => tab.id === Tab.SIMPLE ? handleSimplify() : setActiveTab(tab.id)}
              className={`px-5 py-2.5 rounded-xl flex items-center gap-2 text-sm font-bold transition-all duration-300 ${
                activeTab === tab.id 
                  ? `bg-white shadow-md shadow-stone-200/50 ${tab.activeColor}` 
                  : 'text-stone-500 hover:text-stone-700 hover:bg-stone-200/50'
              }`}
            >
              <tab.icon size={16} className={activeTab === tab.id ? tab.activeBg : ''} />
              {tab.id}
            </button>
          ))}
        </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-8 scroll-smooth">
        
        {/* Diagnosis Tab */}
        {activeTab === Tab.DIAGNOSIS && (
          <div className="space-y-6 animate-fadeIn max-w-4xl">
            
            {/* Analyzed Image with Zoom Effect */}
            {imageBase64 && (
                <div className="bg-white p-2 rounded-[2.5rem] shadow-xl shadow-blue-900/5 border border-white max-w-lg">
                    <div className="relative h-64 w-full rounded-[2rem] overflow-hidden group cursor-crosshair">
                        <img 
                            src={imageBase64} 
                            alt="Diagnosis Crop" 
                            className="w-full h-full object-cover transition-transform duration-700 ease-in-out group-hover:scale-[1.8]" 
                            style={{ transformOrigin: 'center' }}
                        />
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-colors pointer-events-none" />
                        
                        {/* Overlay Hint */}
                        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-black/30 backdrop-blur-md text-white px-4 py-2 rounded-full text-xs font-bold flex items-center gap-2 opacity-100 group-hover:opacity-0 transition-all duration-300 pointer-events-none">
                            <ZoomIn size={14} /> Hover to inspect
                        </div>
                    </div>
                </div>
            )}

            <div className="grid md:grid-cols-2 gap-6">
                 <section className="bg-white/80 backdrop-blur-sm p-6 rounded-3xl border border-indigo-50 shadow-xl shadow-indigo-100/20">
                    <h3 className="font-bold text-lg text-stone-800 mb-4 flex items-center gap-2">
                        <AlertOctagon className="text-indigo-500" size={22} /> Key Analysis
                    </h3>
                    <p className="text-stone-700 leading-relaxed text-sm">{diagnosis.reasoning}</p>
                 </section>
                 
                 <section className="bg-white/80 backdrop-blur-sm p-6 rounded-3xl border border-rose-50 shadow-xl shadow-rose-100/20">
                    <h3 className="font-bold text-lg text-stone-800 mb-4 flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></div> Immediate Actions
                    </h3>
                    <ul className="space-y-3">
                        {diagnosis.immediateSteps.map((step, idx) => (
                        <li key={idx} className="flex items-start gap-4 p-3 bg-rose-50/50 rounded-xl border border-rose-50">
                            <span className="bg-rose-100 text-rose-700 font-bold text-xs h-6 w-6 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">{idx + 1}</span>
                            <span className="text-stone-700 text-sm font-medium pt-0.5">{step}</span>
                        </li>
                        ))}
                    </ul>
                 </section>
            </div>

            {/* 14-Day Plan moved to Diagnosis Tab for better visibility */}
            {diagnosis.treatmentPlan && diagnosis.treatmentPlan.length > 0 && (
                <section className="bg-white/80 backdrop-blur-sm p-6 rounded-3xl border border-blue-50 shadow-xl shadow-blue-100/20">
                    <h3 className="font-bold text-lg text-stone-800 mb-6 flex items-center gap-2">
                        <Calendar className="text-blue-500" size={20} /> 14-Day Recovery Plan
                    </h3>
                    <div className="relative border-l-2 border-blue-100 ml-3 space-y-8 pb-2">
                    {diagnosis.treatmentPlan.map((step, i) => (
                        <div key={i} className="relative pl-8">
                        <div className="absolute -left-[9px] top-0 bg-white border-2 border-blue-400 h-4 w-4 rounded-full"></div>
                        <p className="text-stone-700 text-sm font-medium bg-blue-50/50 p-3 rounded-xl inline-block border border-blue-50">{step}</p>
                        </div>
                    ))}
                    </div>
                </section>
            )}

            {/* Quick Link to Remedies */}
            <button 
                onClick={() => setActiveTab(Tab.TREATMENT)}
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-bold flex items-center justify-center gap-2 hover:shadow-lg hover:shadow-emerald-200 transition-all"
            >
                View Recommended Medicines <ChevronRight size={20} />
            </button>
          </div>
        )}

        {/* Treatment Tab */}
        {activeTab === Tab.TREATMENT && (
          <div className="space-y-8 animate-fadeIn max-w-4xl">
            <div className="grid md:grid-cols-2 gap-6">
              <div className="bg-emerald-50/80 backdrop-blur-sm border-l-4 border-emerald-500 p-6 rounded-r-3xl rounded-l-md shadow-sm">
                <h4 className="font-bold text-emerald-900 mb-4 flex items-center gap-2 text-lg">
                  <Leaf className="fill-emerald-200 text-emerald-600" size={20} /> Organic (Recommended)
                </h4>
                <ul className="space-y-3">
                  {diagnosis.organicOptions.map((opt, i) => (
                      <li key={i} className="flex items-start gap-3 text-emerald-800 text-sm font-medium">
                          <Flower2 size={16} className="text-emerald-500 mt-0.5 flex-shrink-0" />
                          <span className="leading-relaxed">{opt}</span>
                      </li>
                  ))}
                </ul>
              </div>

              <div className="bg-white/80 backdrop-blur-sm border-l-4 border-amber-400 p-6 rounded-r-3xl rounded-l-md shadow-sm">
                <h4 className="font-bold text-stone-800 mb-4 text-lg flex items-center gap-2">
                    <Coins className="text-amber-500" size={20} /> Low-Cost Remedy
                </h4>
                <ul className="space-y-3">
                  {diagnosis.lowCostOptions.map((opt, i) => (
                      <li key={i} className="flex items-start gap-3 text-stone-700 text-sm font-medium">
                           <CheckCircle size={16} className="text-amber-500 mt-0.5 flex-shrink-0" />
                           <span className="leading-relaxed">{opt}</span>
                      </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="bg-white/80 backdrop-blur-sm border border-rose-100 p-6 rounded-3xl shadow-sm relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-rose-50 rounded-bl-full -mr-10 -mt-10 z-0"></div>
                <div className="relative z-10">
                    <h4 className="font-bold text-stone-900 mb-2 flex items-center gap-2">
                        <FlaskConical className="text-rose-500" size={20} /> Chemical Option 
                        <span className="text-[10px] bg-stone-100 text-stone-500 px-2 py-0.5 rounded border border-stone-200 ml-2">Use with caution</span>
                    </h4>
                    <p className="text-stone-600 mb-4 text-sm leading-relaxed border-l-2 border-rose-200 pl-4 mt-2">{diagnosis.chemicalOptions}</p>
                    <div className="bg-rose-50 border border-rose-100 p-4 rounded-xl flex items-start gap-3">
                         <AlertTriangle className="text-rose-500 flex-shrink-0 mt-0.5" size={18} />
                         <div>
                            <p className="text-rose-800 text-xs font-bold uppercase mb-1">Safety First</p>
                            <p className="text-rose-700 text-xs">Wear protective gear. Do not spray near water sources. Dispose of containers responsibly. Always check product label.</p>
                         </div>
                    </div>
                </div>
            </div>
          </div>
        )}

        {/* Prevention Tab */}
        {activeTab === Tab.PREVENTION && (
          <div className="bg-white/80 backdrop-blur-sm p-8 rounded-3xl border border-violet-50 shadow-xl shadow-violet-100/20 animate-fadeIn max-w-4xl">
            <h3 className="font-bold text-xl text-stone-800 mb-6 flex items-center gap-3">
              <div className="bg-violet-100 p-2 rounded-xl text-violet-700"><Shield size={24} /></div> Long-Term Prevention
            </h3>
            <ul className="grid md:grid-cols-2 gap-4">
              {diagnosis.prevention.map((item, i) => (
                <li key={i} className="flex items-start gap-4 bg-stone-50/50 p-5 rounded-2xl border border-stone-100 hover:border-violet-200 transition-colors">
                  <CheckCircle className="text-violet-500 flex-shrink-0 mt-0.5" size={20} />
                  <span className="text-stone-700 font-medium text-sm leading-relaxed">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Simple Mode */}
        {activeTab === Tab.SIMPLE && (
          <div className="bg-gradient-to-br from-amber-50/90 to-orange-50/90 backdrop-blur-sm p-8 rounded-3xl border border-amber-100 shadow-lg animate-fadeIn max-w-4xl">
             {loadingSimple ? (
               <div className="flex flex-col items-center justify-center py-12">
                 <Loader2 className="animate-spin text-amber-500 mb-3" size={40} />
                 <p className="text-amber-600 font-medium">Translating to plain language...</p>
               </div>
             ) : (
               <div className="prose prose-amber max-w-none">
                 <h3 className="text-amber-900 font-bold text-2xl mb-6 flex items-center gap-3">
                   <Sparkles className="text-amber-500 fill-amber-200" size={28} /> Simply Put
                 </h3>
                 <p className="text-amber-900 whitespace-pre-line text-lg leading-relaxed font-medium">
                   {simpleText}
                 </p>
               </div>
             )}
          </div>
        )}

        {/* Chat Section */}
        <div className="mt-8 border-t border-stone-200/50 pt-8 max-w-4xl mx-auto">
          <h3 className="font-bold text-stone-800 mb-6 flex items-center gap-2">
            <Sprout className="text-emerald-600" /> Ask AgroDoctor
          </h3>
          
          <div className="space-y-6 mb-6">
            {chatHistory.length === 0 && (
                <div className="text-center py-8 bg-stone-50/50 rounded-3xl border border-stone-100 border-dashed text-stone-400">
                    <p className="text-sm font-medium mb-3">Have doubts? Ask me anything.</p>
                    <div className="flex flex-wrap justify-center gap-2 px-4">
                        {["Is this safe for pets?", "How often should I water?", "Can I prune the leaves?"].map(q => (
                            <button 
                                key={q} 
                                onClick={() => setChatInput(q)} 
                                className="bg-white border border-stone-200 px-4 py-2 rounded-full text-xs font-bold text-stone-600 hover:border-emerald-300 hover:text-emerald-700 transition-all hover:scale-105 shadow-sm"
                            >
                                {q}
                            </button>
                        ))}
                    </div>
                </div>
            )}
            
            {chatHistory.map((msg, idx) => (
              <div key={idx} className={`flex gap-4 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                 {msg.role === 'model' && (
                     <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0 shadow-sm border border-emerald-200">
                         <Sprout size={20} className="text-emerald-700" />
                     </div>
                 )}
                <div className={`max-w-[85%] p-4 rounded-3xl shadow-md text-sm leading-relaxed ${
                  msg.role === 'user' 
                    ? 'bg-stone-800 text-white rounded-br-none' 
                    : 'bg-emerald-50 text-emerald-900 border border-emerald-100 rounded-bl-none'
                }`}>
                  {msg.text}
                </div>
                {msg.role === 'user' && (
                     <div className="w-10 h-10 rounded-full bg-stone-200 flex items-center justify-center flex-shrink-0 shadow-sm">
                         <User size={20} className="text-stone-500" />
                     </div>
                 )}
              </div>
            ))}
            
            {isChatLoading && (
              <div className="flex gap-4 justify-start">
                 <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
                     <Sprout size={20} className="text-emerald-700" />
                 </div>
                <div className="bg-emerald-50 border border-emerald-100 p-4 rounded-3xl rounded-bl-none shadow-sm flex items-center gap-1.5 min-w-[80px]">
                  <div className="w-2 h-2 bg-emerald-400 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
                  <div className="w-2 h-2 bg-emerald-400 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
                  <div className="w-2 h-2 bg-emerald-400 rounded-full animate-bounce"></div>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          <form onSubmit={handleChatSubmit} className="relative">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask a follow-up question..."
              className="w-full bg-white border border-stone-200 rounded-full py-4 px-6 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent pr-14 shadow-lg shadow-stone-200/40 text-stone-800 placeholder:text-stone-400 font-medium transition-shadow"
            />
            <button 
              type="submit" 
              disabled={isChatLoading || !chatInput.trim()}
              className="absolute right-2 top-2 p-2.5 bg-emerald-600 text-white rounded-full hover:bg-emerald-700 disabled:opacity-50 transition-all hover:scale-105 shadow-md"
            >
              <Send size={18} className="ml-0.5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ResultSection;