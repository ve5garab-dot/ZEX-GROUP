
export interface ContentRow {
  [key: string]: any;
  id?: number;
}

export interface SheetMapping {
  headlineColumn: string;
  visualColumn: string;
  contextColumns: string[];
  businessTypeInferred: string;
}

export interface GeneratedResult {
  rowId: number;
  headline: string;
  prompt: string;
  selectedProductImageIndex?: number;
  generatedImage?: string;
  status: 'pending' | 'success' | 'error';
  errorMessage?: string;
  cost?: number;
}

export interface BrandInfo {
  name: string;
  contact: string;
  styleSummary?: string;
}

export interface UploadedImage {
  file: File;
  preview: string;
  base64: string;
  mimeType: string;
}

export enum GenerationStatus {
  IDLE = 'IDLE',
  ANALYZING_BRAND = 'ANALYZING_BRAND',
  ANALYZING_SHEET = 'ANALYZING_SHEET',
  PROCESSING_ROWS = 'PROCESSING_ROWS',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR',
}

export interface SystemLog {
  id: string;
  timestamp: Date;
  type: 'info' | 'success' | 'error' | 'warning';
  message: string;
  details?: string | any;
}

export interface CostStats {
  totalCost: number;
  avgCostPerImage: number;
  totalImages: number;
  totalErrors: number;
}
