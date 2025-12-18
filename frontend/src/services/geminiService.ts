import { GoogleGenAI, Type } from "@google/genai";
import type { Schema } from "@google/genai";
import type { WildlifeDetection } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export interface AnalysisOptions {
  minConfidence: number;
  sensitivity: 'low' | 'medium' | 'high';
}

const detectionSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    species: {
      type: Type.STRING,
      description: "The identified species of wildlife. If no wildlife is clearly visible, return 'None'.",
    },
    count: {
      type: Type.INTEGER,
      description: "The number of individuals of this species detected.",
    },
    confidence: {
      type: Type.NUMBER,
      description: "Overall confidence score between 0 and 1 for the scene analysis.",
    },
    behavior: {
      type: Type.STRING,
      description: "Brief description of behavior (e.g., grazing, running, resting).",
    },
    description: {
      type: Type.STRING,
      description: "A short assessment of the situation or environment.",
    },
    boundingBoxes: {
      type: Type.ARRAY,
      description: "Bounding boxes for each detected animal or animal group.",
      items: {
        type: Type.OBJECT,
        properties: {
          ymin: { type: Type.NUMBER, description: "Y-coordinate of top edge (0.0-1.0)" },
          xmin: { type: Type.NUMBER, description: "X-coordinate of left edge (0.0-1.0)" },
          ymax: { type: Type.NUMBER, description: "Y-coordinate of bottom edge (0.0-1.0)" },
          xmax: { type: Type.NUMBER, description: "X-coordinate of right edge (0.0-1.0)" },
          label: { type: Type.STRING, description: "Specific label for this box (e.g. 'Lion', 'Herd of Zebras')" },
          confidence: { type: Type.NUMBER, description: "Confidence score for this specific detection (0.0-1.0)" }
        },
        required: ["ymin", "xmin", "ymax", "xmax", "label", "confidence"]
      }
    }
  },
  required: ["species", "count", "confidence", "behavior", "description"],
};

export const analyzeFrame = async (base64Image: string, options: AnalysisOptions = { minConfidence: 0.4, sensitivity: 'medium' }): Promise<Partial<WildlifeDetection> | null> => {
  try {
    // Remove header if present (e.g., "data:image/jpeg;base64,")
    const cleanBase64 = base64Image.replace(/^data:image\/(png|jpeg|webp);base64,/, "");

    let sensitivityPrompt = "";
    if (options.sensitivity === 'high') {
        sensitivityPrompt = "Be highly sensitive. Detect any potential wildlife even if small, partially obscured, or with lower certainty. Pay attention to camouflaged animals.";
    } else if (options.sensitivity === 'low') {
        sensitivityPrompt = "Be conservative. Only detect wildlife that is clearly visible and identifiable with high certainty. Ignore ambiguous shapes.";
    } else {
        sensitivityPrompt = "Balance precision and recall. Identify reasonably visible wildlife, including those partially shaded.";
    }

    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "image/jpeg",
              data: cleanBase64,
            },
          },
          {
            text: `Analyze this aerial view for wildlife. ${sensitivityPrompt} Identify specific animals or groups of animals. Provide a bounding box for each distinct animal or tight group. For each box, provide a label (e.g., 'Giraffe', 'Elephant Group') and a specific confidence score (0.0-1.0). If the image is unclear or no animals are present, state 'None' for species.`,
          },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: detectionSchema,
        systemInstruction: "You are an expert wildlife biologist and aerial surveillance analyst. Your task is to detect and identify wildlife in drone footage with high accuracy. Analyze the image for patterns, shapes, shadows, and thermal signatures (if implied) that indicate animal presence. Differentiate between animals and static objects (rocks, bushes). For grouped animals, estimate the count accurately. Provide tight bounding boxes.",
      },
    });

    const jsonText = response.text;
    if (!jsonText) return null;

    const data = JSON.parse(jsonText);

    if (data.species === 'None' || data.count === 0) {
      return null;
    }

    // Client-side filtering based on confidence threshold
    let filteredBoxes = data.boundingBoxes || [];
    if (filteredBoxes.length > 0) {
        filteredBoxes = filteredBoxes.filter((box: any) => box.confidence >= options.minConfidence);
    }

    // If we filtered out all boxes but the model originally found something, 
    // we strictly treat it as no detection if the user requested a high confidence threshold.
    if ((data.boundingBoxes && data.boundingBoxes.length > 0) && filteredBoxes.length === 0) {
        return null;
    }

    return {
      species: data.species,
      count: filteredBoxes.length > 0 ? filteredBoxes.length : data.count, // Update count to match filtered boxes if boxes exist
      confidence: data.confidence,
      behavior: data.behavior,
      description: data.description,
      boundingBoxes: filteredBoxes
    };

  } catch (error) {
    console.error("Error analyzing frame:", error);
    throw error;
  }
};