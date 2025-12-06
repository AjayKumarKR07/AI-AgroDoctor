export interface DiagnosisResponse {
  issue: string;
  confidence: "High" | "Medium" | "Low";
  reasoning: string;
  immediateSteps: string[];
  treatmentPlan: string[];
  organicOptions: string[];
  lowCostOptions: string[];
  chemicalOptions: string;
  prevention: string[];
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export enum Tab {
  DIAGNOSIS = 'Diagnosis',
  TREATMENT = 'Treatment',
  PREVENTION = 'Prevention',
  SIMPLE = 'Simple Mode'
}

export interface DiagnosisRecord {
  id: string;
  timestamp: number;
  diagnosis: DiagnosisResponse;
  imageBase64: string;
  description: string;
  chatHistory?: ChatMessage[];
}