import React, { useState, useRef, useEffect } from 'react';
import { Camera, Mic, Upload, X, Loader2, ArrowLeft, Image as ImageIcon, ScanSearch, Sprout, RefreshCw, Aperture } from 'lucide-react';

interface InputSectionProps {
  onAnalyze: (image: string, text: string) => void;
  isLoading: boolean;
  initialImage?: string | null;
  onBack?: () => void;
}

const InputSection: React.FC<InputSectionProps> = ({ onAnalyze, isLoading, initialImage, onBack }) => {
  const [image, setImage] = useState<string | null>(initialImage || null);
  const [description, setDescription] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (initialImage) {
        setImage(initialImage);
    }
  }, [initialImage]);

  // Robust Camera Handling
  useEffect(() => {
    let stream: MediaStream | null = null;
    let isMounted = true;

    const startCameraStream = async () => {
      try {
        const s = await navigator.mediaDevices.getUserMedia({ 
          video: { facingMode: 'environment' } 
        });
        stream = s;
        
        if (isMounted && videoRef.current) {
          videoRef.current.srcObject = s;
        } else {
          // If component unmounted or mode changed while loading, stop immediately
          s.getTracks().forEach(track => track.stop());
        }
      } catch (err) {
        console.error("Camera access error:", err);
        if (isMounted) {
          alert("Unable to access camera. Please ensure permissions are granted.");
          setIsCameraOpen(false);
        }
      }
    };

    if (isCameraOpen) {
      startCameraStream();
    }

    // Cleanup function
    return () => {
      isMounted = false;
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [isCameraOpen]);

  const capturePhoto = () => {
      if (videoRef.current) {
          const canvas = document.createElement('canvas');
          canvas.width = videoRef.current.videoWidth;
          canvas.height = videoRef.current.videoHeight;
          const ctx = canvas.getContext('2d');
          if (ctx) {
              ctx.drawImage(videoRef.current, 0, 0);
              // Compress to jpeg
              const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
              setImage(dataUrl);
              setIsCameraOpen(false); // Cleanup handled by useEffect
          }
      }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                let width = img.width;
                let height = img.height;
                const MAX_WIDTH = 800;
                const MAX_HEIGHT = 800;

                if (width > height) {
                    if (width > MAX_WIDTH) {
                        height *= MAX_WIDTH / width;
                        width = MAX_WIDTH;
                    }
                } else {
                    if (height > MAX_HEIGHT) {
                        width *= MAX_HEIGHT / height;
                        height = MAX_HEIGHT;
                    }
                }
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx?.drawImage(img, 0, 0, width, height);
                const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
                setImage(dataUrl);
            };
            img.src = event.target?.result as string;
        };
        reader.readAsDataURL(file);
    }
  };

  const toggleListening = () => {
    if (isListening) {
      setIsListening(false);
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Your browser does not support voice input.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    setIsListening(true);

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setDescription((prev) => prev + (prev ? ' ' : '') + transcript);
      setIsListening(false);
    };

    recognition.onerror = () => {
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.start();
  };

  const handleSubmit = () => {
    if (!image) {
      alert("Please upload a photo of the plant.");
      return;
    }
    const base64Data = image.includes('base64,') ? image.split(',')[1] : image;
    onAnalyze(base64Data, description);
  };

  return (
    <div className="flex flex-col h-full bg-white/60 backdrop-blur-2xl border-r border-white/40 overflow-y-auto shadow-2xl shadow-stone-200/20">
      {/* Header */}
      <div className="p-6 pb-2">
          <div className="flex items-center gap-3 mb-2">
            {onBack && (
                <button onClick={onBack} className="p-2 -ml-2 rounded-full hover:bg-stone-50 text-stone-400 hover:text-stone-800 transition-colors md:hidden">
                    <ArrowLeft size={22} />
                </button>
            )}
            <h2 className="text-xl font-bold text-stone-800 flex items-center gap-2">
                Crop Analysis
            </h2>
          </div>
          <p className="text-stone-500 text-sm font-medium leading-relaxed">
            Upload a clear photo and tell us what you see.
          </p>
      </div>

      <div className="flex-1 px-6 space-y-8 mt-4">
        {/* Image Upload Area - Modern */}
        <div className="space-y-3">
          <label className="text-xs font-bold text-indigo-500 uppercase tracking-wider flex items-center gap-1.5">
             <div className="w-1.5 h-1.5 rounded-full bg-indigo-500"></div> Step 1: Plant Photo
          </label>
          
          <div 
            className={`relative group h-72 rounded-3xl transition-all duration-300 overflow-hidden shadow-inner
                ${image 
                    ? 'border-2 border-indigo-500/50 bg-stone-900 shadow-xl' 
                    : isCameraOpen 
                        ? 'border-0 bg-black'
                        : 'border-2 border-dashed border-stone-200 bg-stone-50/50 hover:border-indigo-400 hover:bg-indigo-50/30'
                }
            `}
          >
            {isCameraOpen ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black">
                    <video 
                        ref={videoRef} 
                        autoPlay 
                        playsInline 
                        muted 
                        className="absolute inset-0 w-full h-full object-cover" 
                    />
                    <div className="absolute bottom-6 flex gap-6 z-10">
                         <button 
                            onClick={() => setIsCameraOpen(false)}
                            className="bg-white/20 backdrop-blur-md p-3 rounded-full text-white hover:bg-white/30 transition-all border border-white/10"
                            title="Close Camera"
                         >
                             <X size={24} />
                         </button>
                         <button 
                            onClick={capturePhoto}
                            className="bg-white p-4 rounded-full text-indigo-600 shadow-lg hover:scale-110 transition-transform ring-4 ring-white/30"
                            title="Capture Photo"
                         >
                             <Aperture size={32} />
                         </button>
                    </div>
                    {/* Grid Overlay */}
                    <div className="absolute inset-0 pointer-events-none opacity-20 grid grid-cols-3 grid-rows-3">
                        <div className="border border-white/50"></div>
                        <div className="border border-white/50"></div>
                        <div className="border border-white/50"></div>
                        <div className="border border-white/50"></div>
                        <div className="border border-white/50"></div>
                        <div className="border border-white/50"></div>
                        <div className="border border-white/50"></div>
                        <div className="border border-white/50"></div>
                        <div className="border border-white/50"></div>
                    </div>
                </div>
            ) : image ? (
              <>
                <img src={image} alt="Preview" className="h-full w-full object-contain opacity-90" />
                <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
                    <p className="text-white text-sm font-medium bg-black/50 px-3 py-1 rounded-full backdrop-blur-sm">Click delete to change</p>
                </div>
                <button 
                  onClick={() => setImage(null)}
                  className="absolute top-4 right-4 bg-white/10 backdrop-blur-md border border-white/20 text-white p-2 rounded-full hover:bg-red-500 transition-colors shadow-lg z-20"
                >
                  <X size={18} />
                </button>
              </>
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                <div className="flex gap-4 mb-4">
                     <button 
                        onClick={() => fileInputRef.current?.click()}
                        className="w-16 h-16 rounded-2xl bg-white shadow-sm border border-stone-100 flex items-center justify-center group-hover:scale-110 transition-transform duration-300 hover:shadow-indigo-100"
                        title="Upload File"
                     >
                        <ImageIcon className="text-indigo-400" size={28} />
                     </button>
                     <button 
                        onClick={() => setIsCameraOpen(true)}
                        className="w-16 h-16 rounded-2xl bg-indigo-500 shadow-lg shadow-indigo-200 border border-indigo-400 flex items-center justify-center group-hover:scale-110 transition-transform duration-300 hover:bg-indigo-600"
                        title="Use Camera"
                     >
                        <Camera className="text-white" size={28} />
                     </button>
                </div>
                <h3 className="text-stone-800 font-bold text-lg mb-1">Upload or Snap</h3>
                <p className="text-stone-400 text-xs max-w-[200px] leading-relaxed">
                    Take a clear picture of the affected leaves or fruit.
                </p>
              </div>
            )}
            <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleImageUpload} />
          </div>
        </div>

        {/* Description Area */}
        <div className="space-y-3">
          <label className="text-xs font-bold text-rose-500 uppercase tracking-wider flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-rose-500"></div> Step 2: Observations
          </label>
          <div className="relative group">
            <textarea
              className="w-full bg-stone-50/50 border border-stone-200 rounded-3xl p-5 pr-14 h-36 focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all resize-none text-stone-700 placeholder:text-stone-400 text-sm leading-relaxed shadow-inner"
              placeholder="E.g., Leaves are turning yellow at the tips, spotted yesterday..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <button
              onClick={toggleListening}
              className={`absolute bottom-4 right-4 p-3 rounded-2xl transition-all duration-300 shadow-sm ${
                  isListening 
                    ? 'bg-red-500 text-white animate-pulse shadow-red-200' 
                    : 'bg-white text-stone-400 hover:text-rose-600 hover:bg-rose-50 border border-stone-200'
              }`}
              title="Speak to describe"
            >
              <Mic size={20} />
            </button>
          </div>
        </div>
      </div>

      {/* Footer Action */}
      <div className="p-6 mt-auto bg-gradient-to-t from-white/80 via-white/50 to-transparent">
        <button
          onClick={handleSubmit}
          disabled={isLoading || !image}
          className={`w-full py-4 px-6 rounded-2xl font-bold text-lg flex items-center justify-center gap-3 transition-all duration-300 shadow-xl ${
            isLoading || !image 
              ? 'bg-stone-100/80 text-stone-400 cursor-not-allowed shadow-none' 
              : 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white hover:shadow-indigo-200 hover:-translate-y-1'
          }`}
        >
          {isLoading ? (
            <>
              <Loader2 className="animate-spin" size={24} /> 
              <span className="animate-pulse">Analyzing Crop...</span>
            </>
          ) : (
            <>
              <ScanSearch size={22} /> Analyze Health
            </>
          )}
        </button>
        <p className="text-[10px] text-stone-300 text-center mt-4 font-medium uppercase tracking-widest">
          Powered by Gemini 3 Pro
        </p>
      </div>
    </div>
  );
};

export default InputSection;