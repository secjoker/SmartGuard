
import { GoogleGenAI, Type } from "@google/genai";
import { DetectedEntity, PiiType } from "../types";

const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key is missing. Please ensure process.env.API_KEY is set.");
  }
  return new GoogleGenAI({ apiKey });
};

export const analyzeTextForPII = async (text: string): Promise<DetectedEntity[]> => {
  const ai = getClient();
  
  // Define the schema for structured output
  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      entities: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            text: { type: Type.STRING, description: "The exact substring extracted from the text." },
            type: { 
              type: Type.STRING, 
              enum: Object.values(PiiType),
              description: "The category of the sensitive information." 
            },
            confidence: { type: Type.NUMBER, description: "Confidence score between 0 and 1." }
          },
          required: ["text", "type", "confidence"]
        }
      }
    },
    required: ["entities"]
  };

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: text,
      config: {
        systemInstruction: `You are an advanced Data Loss Prevention (DLP) agent. 
        Analyze the provided text and identify ALL sensitive Personally Identifiable Information (PII).
        Return the exact text segments found and categorize them strictly into: 
        EMAIL, PHONE, NAME, ADDRESS, ID_CARD, CREDIT_CARD, SSN, PASSPORT, FINANCIAL, OTHER.

        Specific Detection Rules:
        - CREDIT_CARD: Credit/Debit card numbers.
        - SSN: Social Security Numbers.
        - PASSPORT: Passport numbers.
        - ID_CARD: Driver's licenses, National IDs (excluding SSN/Passport).
        - FINANCIAL: Bank accounts, IBAN, routing numbers (excluding Credit Cards).
        
        Be extremely thorough. If a name or entity appears multiple times, list it multiple times or ensure it is captured.`,
        responseMimeType: "application/json",
        responseSchema: responseSchema,
        temperature: 0.1, // Low temperature for deterministic extraction
        maxOutputTokens: 8192, // Increased to prevent JSON truncation on large inputs
      },
    });

    let jsonText = response.text;
    if (!jsonText) return [];

    // Clean up markdown if present (Gemini sometimes adds it even with json mode)
    if (jsonText.startsWith("```")) {
        jsonText = jsonText.replace(/^```(?:json)?\s*/, "").replace(/```\s*$/, "");
    }

    const parsed = JSON.parse(jsonText);
    return parsed.entities || [];
  } catch (error) {
    console.error("Error calling Gemini API:", error);
    throw error;
  }
};
