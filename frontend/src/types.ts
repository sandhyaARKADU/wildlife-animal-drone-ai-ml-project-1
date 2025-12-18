export interface BoundingBox {
  ymin: number;
  xmin: number;
  ymax: number;
  xmax: number;
  label?: string;
  confidence?: number;
}

export interface WildlifeDetection {
  id: string;
  timestamp: number;
  species: string;
  count: number;
  confidence: number;
  behavior: string;
  description: string;
  coordinates: {
    x: number; // Relative X on the map (-100 to 100)
    y: number; // Relative Y on the map (-100 to 100)
  };
  thumbnail?: string; // Base64 of the frame
  boundingBoxes?: BoundingBox[];
}

export enum AnalysisStatus {
  IDLE = 'IDLE',
  ANALYZING = 'ANALYZING',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR'
}

export interface AnalysisStats {
  totalDetections: number;
  speciesBreakdown: Record<string, number>;
  averageConfidence: number;
}