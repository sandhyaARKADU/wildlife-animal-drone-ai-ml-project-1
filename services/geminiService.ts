import { GoogleGenAI, Type, Schema } from "@google/genai";
import { WildlifeDetection } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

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

export const analyzeFrame = async (base64Image: string): Promise<Partial<WildlifeDetection> | null> => {
  try {
    // Remove header if present (e.g., "data:image/jpeg;base64,")
    const cleanBase64 = base64Image.replace(/^data:image\/(png|jpeg|webp);base64,/, "");

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "image/jpeg",
              data: cleanBase64,
            },
          },
          {
            text: "Analyze this aerial view for wildlife. Identify specific animals or groups of animals. Provide a bounding box for each distinct animal or tight group. For each box, provide a label (e.g., 'Giraffe', 'Elephant Group') and a specific confidence score (0.0-1.0). If the image is unclear or no animals are present, state 'None' for species.",
          },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: detectionSchema,
        systemInstruction: "You are an expert wildlife biologist analyzing aerial drone footage. Be precise about species identification. When providing bounding boxes, ensure they tightly frame the animal or animal group and provide a confidence level reflecting the clarity of the detection.",
      },
    });

    const jsonText = response.text;
    if (!jsonText) return null;

    const data = JSON.parse(jsonText);

    if (data.species === 'None' || data.count === 0) {
      return null;
    }

    return {
      species: data.species,
      count: data.count,
      confidence: data.confidence,
      behavior: data.behavior,
      description: data.description,
      boundingBoxes: data.boundingBoxes || []
    };

  } catch (error) {
    console.error("Error analyzing frame:", error);
    throw error;
  }
};