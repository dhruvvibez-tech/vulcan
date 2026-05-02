import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export interface FoodAnalysis {
  foodName: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  confidence: number;
}

export async function analyzeFood(imageUri: string, userContext: string): Promise<FoodAnalysis> {
  // Extract base64 and mime type from data URI
  const mimeType = imageUri.split(';')[0].split(':')[1];
  const base64Data = imageUri.split(',')[1];

  const imagePart = {
    inlineData: {
      data: base64Data,
      mimeType: mimeType,
    },
  };

  const textPart = {
    text: `Analyze this food image and provide nutritional estimates. 
    User Context: ${userContext}
    Return the analysis as a JSON object. Estimate portion sizes accurately.
    Consider the user context for additives like oil, powder, etc.`,
  };

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: { parts: [imagePart, textPart] },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          foodName: { type: Type.STRING, description: "Name of the food identified" },
          calories: { type: Type.NUMBER, description: "Total calories estimate" },
          protein: { type: Type.NUMBER, description: "Protein in grams" },
          carbs: { type: Type.NUMBER, description: "Carbs in grams" },
          fat: { type: Type.NUMBER, description: "Fat in grams" },
          confidence: { type: Type.NUMBER, description: "Confidence score from 0 to 1" },
        },
        required: ["foodName", "calories", "protein", "carbs", "fat", "confidence"],
      },
    },
  });

  const text = response.text;
  if (!text) {
    throw new Error("No response from AI");
  }

  try {
    return JSON.parse(text);
  } catch (e) {
    console.error("Failed to parse Gemini response", e, text);
    throw new Error("Analysis failed to produce valid data.");
  }
}
