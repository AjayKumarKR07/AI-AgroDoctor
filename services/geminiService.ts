import { GoogleGenAI, Type, Schema, Modality } from "@google/genai";
import { DiagnosisResponse, ChatMessage, DiagnosisRecord } from "../types";

// Initialize the client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const diagnosisSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    issue: { type: Type.STRING, description: "The name of the disease, pest, or deficiency." },
    confidence: { type: Type.STRING, enum: ["High", "Medium", "Low"] },
    reasoning: { type: Type.STRING, description: "Why this diagnosis was chosen based on visual cues and description." },
    immediateSteps: { 
      type: Type.ARRAY, 
      items: { type: Type.STRING }, 
      description: "Steps to take today." 
    },
    treatmentPlan: { 
      type: Type.ARRAY, 
      items: { type: Type.STRING },
      description: "Steps for the next 7-14 days."
    },
    organicOptions: { 
      type: Type.ARRAY, 
      items: { type: Type.STRING },
      description: "Safe, organic remedies."
    },
    lowCostOptions: { 
      type: Type.ARRAY, 
      items: { type: Type.STRING },
      description: "Cheap, locally available home remedies."
    },
    chemicalOptions: { 
      type: Type.STRING, 
      description: "Chemical treatments with strict safety warnings." 
    },
    prevention: { 
      type: Type.ARRAY, 
      items: { type: Type.STRING },
      description: "Long term prevention strategies."
    }
  },
  required: ["issue", "confidence", "reasoning", "immediateSteps", "treatmentPlan", "organicOptions", "lowCostOptions", "chemicalOptions", "prevention"]
};

const STORAGE_KEY = 'agro_doctor_session';
const HISTORY_KEY = 'agro_doctor_history';

export interface SessionData {
  diagnosis: DiagnosisResponse | null;
  imageBase64: string | null;
  chatHistory: ChatMessage[];
  currentRecordId?: string | null;
}

// --- Session Management ---

export const saveSession = (data: SessionData) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }
};

export const getSession = (): SessionData | null => {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : null;
  }
  return null;
};

export const clearSession = () => {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(STORAGE_KEY);
  }
};

// --- History Management ---

export const getHistory = (): DiagnosisRecord[] => {
  if (typeof window !== 'undefined') {
    const saved = localStorage.getItem(HISTORY_KEY);
    return saved ? JSON.parse(saved) : [];
  }
  return [];
};

export const saveToHistory = (record: Omit<DiagnosisRecord, 'id' | 'timestamp'>): DiagnosisRecord => {
  if (typeof window !== 'undefined') {
    const history = getHistory();
    const newRecord: DiagnosisRecord = {
      ...record,
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      chatHistory: record.chatHistory || []
    };
    // Prepend new record
    const updated = [newRecord, ...history].slice(0, 20); // Keep last 20
    localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
    return newRecord;
  }
  // Fallback for environment without window
  return { ...record, id: 'temp', timestamp: Date.now() } as DiagnosisRecord;
};

export const updateHistoryRecord = (id: string, updates: Partial<DiagnosisRecord>) => {
  if (typeof window !== 'undefined') {
    const history = getHistory();
    const index = history.findIndex(h => h.id === id);
    if (index !== -1) {
      history[index] = { ...history[index], ...updates };
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    }
  }
};

export const deleteFromHistory = (id: string) => {
    if (typeof window !== 'undefined') {
        const history = getHistory();
        const updated = history.filter(h => h.id !== id);
        localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
    }
}

// --- AI Operations ---

export const analyzePlant = async (
  imageBase64: string, 
  userDescription: string
): Promise<DiagnosisResponse> => {
  try {
    const prompt = `
      You are an expert AI AgroDoctor. Analyze the provided plant image and the farmer's description: "${userDescription}".
      Diagnose the issue (disease, pest, or nutrient deficiency).
      Be precise. If the image is unclear, provide the most likely possibilities but lower the confidence.
      Prioritize safety and clear instructions.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: {
        parts: [
          { inlineData: { mimeType: 'image/jpeg', data: imageBase64 } },
          { text: prompt }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: diagnosisSchema,
        systemInstruction: "You are a helpful, professional agricultural expert. Speak directly to the farmer.",
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    
    return JSON.parse(text) as DiagnosisResponse;

  } catch (error) {
    console.error("Diagnosis Error:", error);
    throw error;
  }
};

export const simplifyExplanation = async (diagnosis: DiagnosisResponse): Promise<string> => {
  try {
    const prompt = `
      Here is a technical diagnosis for a plant issue: ${JSON.stringify(diagnosis)}.
      Rewrite the core findings and key instructions in extremely simple, non-technical language suitable for a farmer with basic literacy.
      Keep it short, encouraging, and clear. Focus on "What is it?" and "What to do now?".
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    return response.text || "Could not simplify text.";
  } catch (error) {
    console.error("Simplify Error:", error);
    return "Error generating simple version.";
  }
};

export const generateSpeech = async (text: string): Promise<AudioBuffer | null> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-preview-tts',
      contents: { parts: [{ text: text }] },
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Aoede' }, // 'Aoede' is often a good, clear voice
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) return null;

    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    const binaryString = atob(base64Audio);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    
    return await audioContext.decodeAudioData(bytes.buffer);
  } catch (error) {
    console.error("TTS Error:", error);
    return null;
  }
};

export const getChatResponse = async (
  history: { role: string, parts: { text: string }[] }[],
  newMessage: string,
  imageBase64?: string
) => {
  try {
    const chat = ai.chats.create({
      model: 'gemini-3-pro-preview',
      history: history,
      config: {
        systemInstruction: "You are AI AgroDoctor. You have just diagnosed a plant problem. Answer the farmer's follow-up questions politely and accurately."
      }
    });

    const response = await chat.sendMessage({ message: newMessage });
    return response.text;
  } catch (error) {
    console.error("Chat Error:", error);
    return "I'm having trouble connecting to the field office. Please try again.";
  }
};