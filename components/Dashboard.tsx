import React, { useEffect, useState } from 'react';
import { Camera, Clock, CloudSun, Leaf, ChevronRight, Trash2, Sun, Cloud, Wind, Droplets, MapPin, Snowflake, Loader2, Sprout, Umbrella, Calendar, Zap, Moon, Share2, Check, BarChart3, AlertCircle } from 'lucide-react';
import { DiagnosisRecord } from '../types';
import { getHistory, deleteFromHistory } from '../services/geminiService';

interface DashboardProps {
  onNewScan: () => void;
  onLoadRecord: (record: DiagnosisRecord) => void;
}

// Weather Interface
interface WeatherData {
  current: {
    temp: number;
    humidity: number;
    wind: number;
    code: number;
    isDay: number;
  };
  daily: {
    time: string[];
    code: number[];
    tempMax: number[];
    tempMin: number[];
    rainProb: number[];
  };
  hourly: {
    time: string[];
    code: number[];
    temp: number[];
    rainProb: number[];
    isDay: number[];
  };
  isFallback?: boolean;
}

const WeatherIcon = ({ code, size = 24, isHeader = false, isDay = true }: { code: number, size?: number, isHeader?: boolean, isDay?: boolean }) => {
  const containerStyle = { width: size, height: size };
  
  // Color Palette
  const c = {
    sun: isHeader ? "text-yellow-300 drop-shadow-md" : "text-amber-500",
    moon: isHeader ? "text-indigo-200 drop-shadow-md" : "text-indigo-400",
    cloudBase: isHeader ? "text-white/80 drop-shadow-sm" : "text-stone-300",
    cloudDark: isHeader ? "text-white/60 drop-shadow-sm" : "text-stone-400",
    cloudDarker: isHeader ? "text-white/40" : "text-slate-500",
    rainLight: isHeader ? "text-cyan-200" : "text-cyan-400",
    rain: isHeader ? "text-blue-300" : "text-blue-500",
    rainDark: isHeader ? "text-blue-400" : "text-blue-700",
    bolt: isHeader ? "text-yellow-200" : "text-amber-400",
    snow: isHeader ? "text-white" : "text-sky-300",
  };

  // Helper for rain drops
  const RainDrops = ({ count = 3, color = c.rain, speed = "normal" }: { count?: number, color?: string, speed?: "normal" | "fast" | "slow" }) => (
    <div className={`absolute bottom-0 left-1/2 -translate-x-1/2 flex gap-[2px] ${color}`}>
        {Array.from({ length: count }).map((_, i) => (
            <div key={i} className={`w-1 h-1.5 bg-current rounded-full animate-[bounce_${speed === 'fast' ? '0.8s' : speed === 'slow' ? '1.5s' : '1.2s'}_infinite]`} style={{ animationDelay: `${i * 150}ms` }}></div>
        ))}
    </div>
  );

  // Clear Sky (0)
  if (code === 0) {
    if (!isDay) {
        return (
          <div className="relative flex items-center justify-center" style={containerStyle}>
             <Moon size={size * 0.8} className={`${c.moon}`} fill="currentColor" />
             <span className="absolute top-1 right-1 w-0.5 h-0.5 bg-white rounded-full animate-ping" />
          </div>
        );
    }
    return (
      <div className="relative flex items-center justify-center" style={containerStyle}>
        <Sun size={size} className={`${c.sun} animate-[spin_12s_linear_infinite]`} fill={isHeader ? "currentColor" : "none"} />
      </div>
    );
  }

  // Mainly Clear (1)
  if (code === 1) {
      if (!isDay) {
        return (
          <div className="relative flex items-center justify-center" style={containerStyle}>
             <Moon size={size * 0.8} className={`${c.moon}`} />
          </div>
        );
    }
    return (
      <div className="relative flex items-center justify-center" style={containerStyle}>
        <Sun size={size} className={`${c.sun}`} />
      </div>
    );
  }

  // Partly Cloudy (2)
  if (code === 2) {
    if (!isDay) {
        return (
          <div className="relative" style={containerStyle}>
            <Moon size={size * 0.6} className={`absolute top-0 right-0 ${c.moon}`} />
            <Cloud size={size * 0.75} className={`absolute bottom-0 left-0 ${c.cloudBase} fill-current`} />
          </div>
        );
    }
    return (
      <div className="relative" style={containerStyle}>
        <Sun size={size * 0.6} className={`absolute top-0 right-0 ${c.sun} animate-[spin_12s_linear_infinite]`} />
        <Cloud size={size * 0.75} className={`absolute bottom-0 left-0 ${c.cloudBase} fill-current`} />
      </div>
    );
  }

  // Overcast (3)
  if (code === 3) {
      return (
        <div className="relative" style={containerStyle}>
            <Cloud size={size * 0.75} className={`absolute top-0 right-0 ${c.cloudBase} opacity-70`} fill="currentColor" />
            <Cloud size={size * 0.75} className={`absolute bottom-0 left-0 ${c.cloudDark} fill-current`} />
        </div>
      );
  }

  // Fog (45, 48)
  if (code === 45 || code === 48) {
    return (
      <div className="relative" style={containerStyle}>
        <div className={`absolute top-1/2 left-0 w-full h-0.5 ${isHeader ? 'bg-white/40' : 'bg-stone-300'} rounded-full`}></div>
        <div className={`absolute top-2/3 left-0 w-3/4 h-0.5 ${isHeader ? 'bg-white/40' : 'bg-stone-300'} rounded-full`}></div>
        <Cloud size={size * 0.75} className={`absolute bottom-1 left-0 ${c.cloudBase} opacity-80`} fill="currentColor" />
      </div>
    );
  }

  // Drizzle (51, 53, 55)
  if ([51, 53, 55].includes(code)) {
    return (
      <div className="relative" style={containerStyle}>
        <Cloud size={size * 0.75} className={`absolute top-0 left-1 ${c.cloudDark} fill-current`} />
        <RainDrops count={2} color={c.rainLight} speed="slow" />
      </div>
    );
  }

  // Freezing Drizzle/Rain (56, 57, 66, 67)
  if ([56, 57, 66, 67].includes(code)) {
      return (
        <div className="relative" style={containerStyle}>
            <Cloud size={size * 0.75} className={`absolute top-0 left-1 ${c.cloudDark} fill-current`} />
            <div className={`absolute bottom-0 left-1/2 -translate-x-1/2 flex items-center gap-1 ${c.rain}`}>
                <div className="w-1 h-1.5 bg-current rounded-full animate-bounce"></div>
                <Snowflake size={size * 0.3} className={`${c.snow} animate-spin`} />
            </div>
        </div>
      );
  }

  // Rain (61, 63, 80, 81)
  if ([61, 63, 80, 81].includes(code)) {
    return (
      <div className="relative" style={containerStyle}>
        <Cloud size={size * 0.75} className={`absolute top-0 left-1 ${c.cloudDark} fill-current`} />
        <RainDrops count={3} color={c.rain} speed="normal" />
      </div>
    );
  }

  // Heavy Rain (65, 82)
  if ([65, 82].includes(code)) {
    return (
      <div className="relative" style={containerStyle}>
        <Cloud size={size * 0.75} className={`absolute top-0 left-1 ${c.cloudDarker} fill-current`} />
        <RainDrops count={3} color={c.rainDark} speed="fast" />
        <div className={`absolute top-1 left-0 w-full h-full flex justify-center opacity-30`}>
             <div className="w-px h-full bg-current rotate-12"></div>
        </div>
      </div>
    );
  }

  // Snow (71, 73, 75, 77, 85, 86)
  if ([71, 73, 75, 77, 85, 86].includes(code)) {
     return (
      <div className="relative" style={containerStyle}>
        <Cloud size={size * 0.75} className={`absolute top-0 left-1 ${c.cloudDark} fill-current`} />
        <div className="absolute bottom-0 right-0 flex gap-0.5">
             <Snowflake size={size * 0.3} className={`${c.snow} animate-[spin_3s_linear_infinite]`} />
             <Snowflake size={size * 0.25} className={`${c.snow} animate-[spin_2s_linear_infinite] delay-75`} />
        </div>
      </div>
     );
  }

  // Thunderstorm (95)
  if (code === 95) {
     return (
      <div className="relative" style={containerStyle}>
         <Cloud size={size * 0.8} className={`absolute top-0 left-1 ${c.cloudDarker} fill-current`} />
         <Zap size={size * 0.4} className={`absolute bottom-0 right-1 ${c.bolt} animate-pulse`} fill="currentColor" />
      </div>
     )
  }

  // Thunderstorm with Hail (96, 99)
  if (code === 96 || code === 99) {
    return (
     <div className="relative" style={containerStyle}>
        <Cloud size={size * 0.8} className={`absolute top-0 left-1 ${c.cloudDarker} fill-current`} />
        <Zap size={size * 0.4} className={`absolute bottom-0 right-2 ${c.bolt} animate-pulse`} fill="currentColor" />
        <div className="absolute bottom-0 right-0 w-1.5 h-1.5 bg-white rounded-full border border-stone-300"></div>
     </div>
    )
 }

  // Default
  return <CloudSun size={size} className={c.cloudBase} />;
};

const Dashboard: React.FC<DashboardProps> = ({ onNewScan, onLoadRecord }) => {
  const [history, setHistory] = useState<DiagnosisRecord[]>([]);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [loadingWeather, setLoadingWeather] = useState(true);
  const [weatherView, setWeatherView] = useState<'hourly' | 'daily'>('hourly');
  const [feedbackId, setFeedbackId] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string>('');
  
  useEffect(() => {
    setHistory(getHistory());
    fetchWeather();
  }, []);

  const handleDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (confirm('Are you sure you want to delete this record?')) {
        deleteFromHistory(id);
        setHistory(getHistory());
    }
  };

  const handleShare = async (e: React.MouseEvent, record: DiagnosisRecord) => {
    e.stopPropagation();
    
    // Construct Share Data
    const shareDataObj = {
        issue: record.diagnosis.issue,
        confidence: record.diagnosis.confidence,
        reasoning: record.diagnosis.reasoning,
        immediateSteps: record.diagnosis.immediateSteps,
        treatmentPlan: record.diagnosis.treatmentPlan,
        organicOptions: record.diagnosis.organicOptions,
        lowCostOptions: record.diagnosis.lowCostOptions,
        chemicalOptions: record.diagnosis.chemicalOptions,
        prevention: record.diagnosis.prevention
    };

    const jsonStr = JSON.stringify(shareDataObj);
    const encoded = btoa(unescape(encodeURIComponent(jsonStr)));
    const link = `${window.location.origin}${window.location.pathname}?share=${encoded}`;
    
    const shareText = `🌱 AI AgroDoctor Diagnosis
    
🚨 Issue: ${record.diagnosis.issue}
📊 Confidence: ${record.diagnosis.confidence} Match
💡 Why: ${record.diagnosis.reasoning}
⚡ Immediate Action: ${record.diagnosis.immediateSteps[0]}
💊 Recommended Treatment: ${record.diagnosis.organicOptions[0]}
📲 View full report: ${link}`;

    if (navigator.share) {
        try { 
            await navigator.share({ 
                title: `AgroDoctor: ${record.diagnosis.issue}`, 
                text: shareText,
                url: link 
            }); 
            setFeedbackMessage('Shared');
            setFeedbackId(record.id);
            setTimeout(() => setFeedbackId(null), 2000);
        } catch (e) {
            // Share cancelled
        }
    } else {
        try { 
            await navigator.clipboard.writeText(shareText); 
            setFeedbackMessage('Link Copied');
            setFeedbackId(record.id);
            setTimeout(() => setFeedbackId(null), 2000);
        } catch (e) {
            alert("Could not copy link.");
        }
    }
  };

  const fetchWeather = () => {
    const fetchFromApi = async (lat: number, long: number, isFallback: boolean) => {
        try {
            // Added is_day to hourly and current
            const response = await fetch(
                `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${long}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&hourly=temperature_2m,precipitation_probability,weather_code,is_day&timezone=auto`
            );
            const data = await response.json();

            // Process Hourly Data: Get next 24 hours starting from current hour
            // Open-Meteo returns 7 days of hourly data. We need to find "now".
            const now = new Date();
            const currentIsoHour = now.toISOString().slice(0, 13); // "2023-10-27T10"
            
            let startIndex = data.hourly.time.findIndex((t: string) => t.startsWith(currentIsoHour));
            if (startIndex === -1) startIndex = 0; // Fallback

            const hTime = data.hourly.time.slice(startIndex, startIndex + 24);
            const hCode = data.hourly.weather_code.slice(startIndex, startIndex + 24);
            const hTemp = data.hourly.temperature_2m.slice(startIndex, startIndex + 24);
            const hRain = data.hourly.precipitation_probability.slice(startIndex, startIndex + 24);
            const hIsDay = data.hourly.is_day.slice(startIndex, startIndex + 24);

            setWeather({
                current: {
                    temp: Math.round(data.current.temperature_2m),
                    humidity: data.current.relative_humidity_2m,
                    wind: data.current.wind_speed_10m,
                    code: data.current.weather_code,
                    isDay: data.current.is_day
                },
                daily: {
                    time: data.daily.time,
                    code: data.daily.weather_code,
                    tempMax: data.daily.temperature_2m_max,
                    tempMin: data.daily.temperature_2m_min,
                    rainProb: data.daily.precipitation_probability_max || []
                },
                hourly: {
                    time: hTime,
                    code: hCode,
                    temp: hTemp,
                    rainProb: hRain,
                    isDay: hIsDay
                },
                isFallback
            });
        } catch (error) {
            console.error("Weather fetch failed", error);
        } finally {
            setLoadingWeather(false);
        }
    };

    if (!navigator.geolocation) {
      // Fallback to a central agricultural location (Kansas, USA)
      fetchFromApi(39.8283, -98.5795, true);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
         fetchFromApi(position.coords.latitude, position.coords.longitude, false);
      },
      (err) => {
        console.warn("Geolocation denied, using fallback", err);
        fetchFromApi(39.8283, -98.5795, true);
      }
    );
  };

  const getDayName = (dateStr: string) => {
    const date = new Date(dateStr);
    const today = new Date();
    if (date.getDate() === today.getDate() && date.getMonth() === today.getMonth()) return 'Today';
    return date.toLocaleDateString('en-US', { weekday: 'short' });
  };

  const getHour = (dateStr: string) => {
      return new Date(dateStr).toLocaleTimeString('en-US', { hour: 'numeric', hour12: true });
  }

  const getFieldInsight = (w: WeatherData) => {
    const { code, wind, temp } = w.current;
    // Simple logic for insights
    if (code >= 51 || (w.daily.rainProb?.[0] || 0) > 60) return { text: "Rain likely. Delay chemical spraying.", color: "text-blue-700", bg: "bg-blue-50/80 border-blue-100", icon: Umbrella };
    if (wind > 20) return { text: "High winds. Avoid spraying to prevent drift.", color: "text-amber-700", bg: "bg-amber-50/80 border-amber-100", icon: Wind };
    if (temp > 30) return { text: "High heat. Irrigate early to prevent stress.", color: "text-orange-700", bg: "bg-orange-50/80 border-orange-100", icon: Sun };
    if (temp < 5) return { text: "Frost risk. Protect sensitive seedlings.", color: "text-cyan-700", bg: "bg-cyan-50/80 border-cyan-100", icon: Snowflake };
    return { text: "Conditions are good for field work today.", color: "text-emerald-700", bg: "bg-emerald-50/80 border-emerald-100", icon: Sprout };
  };

  const getWeatherLabel = (code: number) => {
      if (code === 0) return 'Clear Sky';
      if (code < 3) return 'Partly Cloudy';
      if (code === 3) return 'Overcast';
      if (code < 50) return 'Foggy';
      if (code < 60) return 'Drizzle';
      if (code < 80) return 'Rain';
      if (code < 99) return 'Storm';
      return 'Cloudy';
  }

  return (
    <div className="h-full bg-transparent overflow-y-auto">
      {/* Premium Header with Rich Gradient & Organic Shape */}
      <div className="relative bg-gradient-to-br from-teal-800/90 via-emerald-800/90 to-blue-900/90 backdrop-blur-md text-white pt-8 px-5 pb-16 rounded-b-[2.5rem] shadow-2xl shadow-emerald-900/20 z-0 overflow-hidden border-b border-white/10">
        {/* Decorative background elements */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-emerald-500/10 rounded-full blur-2xl translate-y-1/3 -translate-x-1/3"></div>

        <div className="relative max-w-4xl mx-auto flex justify-between items-start">
            <div>
                <div className="flex items-center gap-2 mb-1 opacity-80">
                    <Sun size={14} className="text-yellow-300" />
                    <p className="text-emerald-100 text-xs font-medium tracking-wide uppercase">Farm Overview</p>
                </div>
                <h1 className="text-2xl font-bold tracking-tight text-white drop-shadow-sm">Good Morning</h1>
                <p className="text-emerald-200/80 text-sm font-medium mt-1">Ready for today's tasks?</p>
            </div>
            
            {/* Glassmorphism Weather Widget */}
            <div className="bg-white/10 backdrop-blur-md border border-white/20 p-3 rounded-2xl flex items-center gap-4 shadow-lg hover:bg-white/15 transition-colors cursor-default">
                {loadingWeather ? (
                  <Loader2 size={20} className="animate-spin text-emerald-200" />
                ) : weather ? (
                  <>
                    <div className="flex items-center gap-3 pr-4 border-r border-white/20">
                        <WeatherIcon 
                            code={weather.current.code} 
                            size={36} 
                            isHeader={true} 
                            isDay={weather.current.isDay === 1} 
                        />
                        <div>
                            <p className="text-2xl font-bold leading-none tracking-tight">{weather.current.temp}°</p>
                            <p className="text-[10px] text-emerald-100 uppercase tracking-wider mt-1 font-medium">
                               {getWeatherLabel(weather.current.code)}
                            </p>
                        </div>
                    </div>
                    
                    <div className="flex flex-col justify-center gap-1.5 min-w-[60px]">
                        <div className="flex items-center gap-2" title="Wind Speed">
                            <Wind size={12} className="text-emerald-200" />
                            <span className="text-[11px] font-medium text-white/90">{weather.current.wind} <span className="text-[9px] opacity-70">km/h</span></span>
                        </div>
                        <div className="flex items-center gap-2" title="Humidity">
                            <Droplets size={12} className="text-blue-200" />
                            <span className="text-[11px] font-medium text-white/90">{weather.current.humidity}<span className="text-[9px] opacity-70">%</span></span>
                        </div>
                    </div>
                  </>
                ) : (
                  <>
                    <CloudSun size={20} className="text-emerald-200" />
                    <div>
                        <p className="text-sm font-bold leading-tight">--</p>
                    </div>
                  </>
                )}
            </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="max-w-4xl mx-auto px-5 -mt-10 pb-10 space-y-6 relative z-10">
        
        {/* Quick Scan Card - Hero Style */}
        <div 
            className="bg-white/80 backdrop-blur-xl p-5 rounded-3xl shadow-xl shadow-stone-200/30 flex items-center justify-between hover:translate-y-[-2px] hover:shadow-2xl transition-all duration-300 cursor-pointer border border-white/60 relative overflow-hidden group" 
            onClick={onNewScan}
        >
            {/* Background pattern */}
            <div className="absolute right-0 top-0 w-32 h-32 bg-emerald-50 rounded-full blur-2xl translate-x-1/3 -translate-y-1/3 opacity-0 group-hover:opacity-100 transition-opacity"></div>
            
            <div className="flex items-center gap-5 relative">
                <div className="h-14 w-14 bg-gradient-to-br from-emerald-400 to-teal-600 rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-200/50 group-hover:scale-105 transition-transform duration-300 border border-white/20">
                    <Sprout size={26} className="text-white" />
                </div>
                <div>
                    <h2 className="text-lg font-bold text-stone-800 group-hover:text-emerald-700 transition-colors">Plant Health Check</h2>
                    <p className="text-stone-500 text-xs font-medium mt-0.5">Diagnose issues with AI</p>
                </div>
            </div>
            
            <button className="bg-stone-900 text-white pl-5 pr-1.5 py-1.5 rounded-full font-bold text-sm shadow-lg shadow-stone-900/20 group-hover:bg-emerald-600 group-hover:shadow-emerald-200 transition-all z-10 flex items-center gap-3">
                <span>AI AgroDoctor</span>
                <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center group-hover:bg-white/30 transition-colors">
                    <ChevronRight size={20} className="ml-0.5" />
                </div>
            </button>
        </div>

        {/* Floating Stats Cards - Multicolor */}
        <div className="grid grid-cols-3 gap-4">
            {[
                { label: "Total Scans", value: history.length, color: "text-blue-700", bg: "bg-blue-50/80 border-blue-100", icon: BarChart3 },
                { label: "Healthy", value: history.filter(h => h.diagnosis.issue.toLowerCase().includes('healthy')).length, color: "text-emerald-700", bg: "bg-emerald-50/80 border-emerald-100", icon: Check },
                { label: "Issues", value: history.filter(h => !h.diagnosis.issue.toLowerCase().includes('healthy')).length, color: "text-rose-700", bg: "bg-rose-50/80 border-rose-100", icon: AlertCircle }
            ].map((stat, i) => (
                <div key={i} className={`${stat.bg} backdrop-blur-md border p-4 rounded-2xl shadow-lg shadow-stone-200/20 text-center flex flex-col items-center justify-center hover:scale-105 transition-transform duration-300`}>
                    <p className={`text-[10px] font-bold uppercase tracking-wide mb-1 opacity-70 ${stat.color}`}>{stat.label}</p>
                    <p className={`text-2xl font-black ${stat.color}`}>{stat.value}</p>
                </div>
            ))}
        </div>

        {/* Detailed Weather Card */}
        <div className="bg-white/80 backdrop-blur-xl p-6 rounded-3xl shadow-xl shadow-stone-200/30 border border-white/60">
            <div className="flex justify-between items-center mb-5">
                <h3 className="text-base font-bold text-stone-800 flex items-center gap-2.5">
                    <div className="bg-indigo-100 p-1.5 rounded-lg text-indigo-600">
                        <CloudSun size={18} />
                    </div>
                    Field Forecast
                </h3>
                
                {/* Modern Toggle */}
                <div className="flex bg-stone-100/50 p-1 rounded-xl">
                    <button 
                        onClick={() => setWeatherView('hourly')} 
                        className={`px-3 py-1.5 text-[10px] font-bold rounded-lg transition-all duration-300 ${
                            weatherView === 'hourly' ? 'bg-white shadow-sm' : 'text-stone-400 hover:text-stone-600'
                        }`}
                    >
                        Hourly
                    </button>
                    <button 
                        onClick={() => setWeatherView('daily')} 
                        className={`px-3 py-1.5 text-[10px] font-bold rounded-lg transition-all duration-300 ${
                            weatherView === 'daily' ? 'bg-white shadow-sm' : 'text-stone-400 hover:text-stone-600'
                        }`}
                    >
                        5 Days
                    </button>
                </div>
            </div>

            {weather ? (
                <>
                    {/* Location Pill */}
                    <div className="flex items-center gap-1.5 mb-4 px-3 py-1.5 bg-stone-50/50 rounded-full w-fit border border-stone-100">
                        <MapPin size={12} className="text-emerald-500" />
                        <span className="text-[10px] font-bold text-stone-500 uppercase tracking-wide">
                            {weather.isFallback ? "Regional Forecast" : "Your Location"}
                        </span>
                    </div>

                    {/* Scrollable Forecast */}
                    <div className="flex overflow-x-auto gap-3 pb-2 -mx-2 px-2 scrollbar-hide">
                        {weatherView === 'hourly' ? (
                            weather.hourly.time.map((time, i) => (
                                <div key={i} className="flex-shrink-0 flex flex-col items-center justify-between min-w-[4rem] h-28 bg-stone-50/50 p-2.5 rounded-2xl border border-stone-100 hover:bg-white hover:shadow-md transition-all">
                                    <span className="text-[10px] font-bold text-stone-400">{getHour(time)}</span>
                                    <div className="my-auto scale-110">
                                        <WeatherIcon code={weather.hourly.code[i]} size={24} isDay={weather.hourly.isDay[i] === 1} />
                                    </div>
                                    <div className="text-center">
                                        <span className="block text-sm font-black text-stone-800">{Math.round(weather.hourly.temp[i])}°</span>
                                        {weather.hourly.rainProb[i] > 0 && (
                                            <span className="text-[9px] text-blue-500 font-bold flex items-center justify-center gap-0.5 mt-0.5">
                                                <Droplets size={8} /> {weather.hourly.rainProb[i]}%
                                            </span>
                                        )}
                                    </div>
                                </div>
                            ))
                        ) : (
                            weather.daily.time.map((time, i) => (
                                <div key={i} className="flex-shrink-0 flex flex-col items-center justify-between min-w-[4.5rem] h-28 bg-stone-50/50 p-2.5 rounded-2xl border border-stone-100 hover:bg-white hover:shadow-md transition-all">
                                    <span className="text-[10px] font-bold text-stone-400">{getDayName(time)}</span>
                                    <div className="my-auto scale-110">
                                        <WeatherIcon code={weather.daily.code[i]} size={28} />
                                    </div>
                                    <div className="flex items-end gap-1 text-xs">
                                        <span className="font-black text-stone-800">{Math.round(weather.daily.tempMax[i])}°</span>
                                        <span className="text-stone-400 font-medium text-[10px] mb-0.5">{Math.round(weather.daily.tempMin[i])}°</span>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>

                    {/* AI Insight Pill */}
                    {weather && (() => {
                        const insight = getFieldInsight(weather);
                        return (
                            <div className={`mt-5 p-4 rounded-2xl border flex items-start gap-4 ${insight.bg} backdrop-blur-sm`}>
                                <div className={`p-2 rounded-xl bg-white/60 shadow-sm ${insight.color}`}>
                                    <insight.icon size={20} />
                                </div>
                                <div>
                                    <p className={`text-[10px] font-bold uppercase tracking-wider mb-0.5 opacity-70 ${insight.color}`}>Field Advice</p>
                                    <p className={`text-xs font-bold leading-relaxed ${insight.color}`}>{insight.text}</p>
                                </div>
                            </div>
                        );
                    })()}
                </>
            ) : (
                <div className="py-10 text-center text-stone-400 text-xs font-medium animate-pulse">Gathering weather data...</div>
            )}
        </div>

        {/* Recent Activity List */}
        <div className="bg-white/80 backdrop-blur-xl p-6 rounded-3xl shadow-xl shadow-stone-200/30 border border-white/60">
          <h3 className="text-base font-bold text-stone-800 mb-4 flex items-center gap-2.5">
            <div className="bg-rose-100 p-1.5 rounded-lg text-rose-600">
                <Clock size={18} />
            </div>
            Recent Diagnosis
          </h3>
          
          {history.length === 0 ? (
            <div className="text-center py-8 text-stone-400 border-2 border-dashed border-stone-100 rounded-2xl">
                <Leaf className="mx-auto mb-3 opacity-20" size={40} />
                <p className="text-xs font-medium">No recent scans found.</p>
                <button onClick={onNewScan} className="mt-3 text-indigo-600 text-xs font-bold hover:underline">Start a new scan</button>
            </div>
          ) : (
            <div className="space-y-3">
                {history.map((record) => (
                    <div 
                        key={record.id} 
                        className="flex items-center gap-4 p-3 bg-stone-50/50 rounded-2xl border border-stone-100 hover:border-indigo-200 hover:bg-indigo-50/30 transition-all cursor-pointer group backdrop-blur-sm"
                        onClick={() => onLoadRecord(record)}
                    >
                        <div className="h-14 w-14 rounded-xl overflow-hidden bg-stone-200 flex-shrink-0 shadow-sm border border-white">
                            <img src={record.imageBase64} alt="Crop" className="h-full w-full object-cover" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <h4 className="text-sm font-bold text-stone-800 truncate mb-0.5">{record.diagnosis.issue}</h4>
                            <p className="text-[10px] text-stone-400 font-medium">{new Date(record.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute:'2-digit' })}</p>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                            <span className={`text-[9px] px-2.5 py-1 rounded-full font-bold whitespace-nowrap shadow-sm ${
                                record.diagnosis.confidence === 'High' ? 'bg-emerald-100 text-emerald-700' :
                                record.diagnosis.confidence === 'Medium' ? 'bg-amber-100 text-amber-700' :
                                'bg-rose-100 text-rose-700'
                            }`}>
                                {record.diagnosis.confidence}
                            </span>
                            <div className="flex gap-1 relative">
                                <button 
                                    onClick={(e) => handleShare(e, record)}
                                    className={`p-1.5 rounded-full border transition-all shadow-sm relative z-10 ${
                                        feedbackId === record.id 
                                        ? 'bg-indigo-500 border-indigo-500 text-white scale-110' 
                                        : 'bg-white border-stone-100 text-stone-400 hover:text-indigo-600 hover:border-indigo-200 hover:bg-indigo-50'
                                    }`}
                                    title="Share Analysis"
                                >
                                    {feedbackId === record.id ? <Check size={14} /> : <Share2 size={14} />}
                                </button>
                                
                                {feedbackId === record.id && (
                                    <div className="absolute bottom-full mb-2 right-0 bg-stone-800 text-white text-[10px] font-bold px-2 py-1 rounded-lg shadow-xl whitespace-nowrap z-20 animate-bounce">
                                        {feedbackMessage}
                                        <div className="absolute -bottom-1 right-2 w-2 h-2 bg-stone-800 rotate-45"></div>
                                    </div>
                                )}

                                <button 
                                    onClick={(e) => handleDelete(e, record.id)}
                                    className="p-1.5 rounded-full bg-white border border-stone-100 text-stone-400 hover:text-red-600 hover:border-red-200 hover:bg-red-50 transition-all shadow-sm"
                                    title="Delete Record"
                                >
                                    <Trash2 size={14} />
                                </button>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
          )}
        </div>
        
        {/* Footer */}
        <div className="text-center pb-4 opacity-40">
            <p className="text-[10px] font-bold text-stone-500 uppercase tracking-widest">AI AgroDoctor v1.0</p>
        </div>

      </div>
    </div>
  );
};

export default Dashboard;