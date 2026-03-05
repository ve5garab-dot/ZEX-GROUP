
import { GoogleGenAI, Type } from "@google/genai";
import { BrandInfo, ContentRow, UploadedImage, SheetMapping } from "../types";

const getAIClient = () => {
  if (!process.env.API_KEY) {
    throw new Error("API Key is missing.");
  }
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

const cleanJson = (text: string | undefined): any => {
  if (!text) return null;
  let clean = text.trim();
  clean = clean.replace(/^```(json)?\s*/i, '').replace(/\s*```$/, '');
  clean = clean.replace(/:\s*(-?\d{16,})/g, ': -1'); 
  clean = clean.replace(/,(\s*[}\]])/g, '$1');

  try {
    return JSON.parse(clean);
  } catch (e) {
    const firstOpen = text.indexOf('{');
    const lastClose = text.lastIndexOf('}');
    if (firstOpen !== -1 && lastClose !== -1 && lastClose > firstOpen) {
      try { return JSON.parse(text.substring(firstOpen, lastClose + 1)); } catch (innerE) {}
    }
    return null;
  }
};

export const analyzeSheetSchema = async (sampleRows: any[]): Promise<SheetMapping> => {
  const ai = getAIClient();
  const headers = Object.keys(sampleRows[0] || {});
  const dataSnippet = JSON.stringify(sampleRows.slice(0, 3));

  const prompt = `
    Analyze this Excel sheet structure. 
    Headers: ${headers.join(', ')}
    Data Samples: ${dataSnippet}

    Identify:
    1. "headlineColumn": Which column likely contains the main text or title?
    2. "visualColumn": Which column likely describes the visual idea or image prompt?
    3. "contextColumns": List all other columns that provide useful context for generating a design.
    4. "businessTypeInferred": What kind of business is this based on the data? (e.g., Real Estate, Food, Tech).

    Return JSON.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: { parts: [{ text: prompt }] },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            headlineColumn: { type: Type.STRING },
            visualColumn: { type: Type.STRING },
            contextColumns: { type: Type.ARRAY, items: { type: Type.STRING } },
            businessTypeInferred: { type: Type.STRING }
          }
        }
      }
    });
    return cleanJson(response.text);
  } catch (e) {
    console.error("Sheet Analysis Failed", e);
    return {
      headlineColumn: headers[0],
      visualColumn: headers[headers.length - 1],
      contextColumns: headers,
      businessTypeInferred: "General"
    };
  }
};

export const analyzeVisualDna = async (images: UploadedImage[]): Promise<BrandInfo> => {
  if (images.length === 0) return { name: '', contact: '' };
  const ai = getAIClient();
  const parts: any[] = [];
  images.slice(0, 4).forEach((img, i) => {
    if (img.base64 && img.base64.length > 100) {
      parts.push({ text: `[STYLE_IMAGE_${i}]` });
      parts.push({ inlineData: { mimeType: img.mimeType, data: img.base64 } });
    }
  });

  const prompt = `Analyze these brand images. Extract Brand Name (name), Contact info (contact), and a summary of the design style (styleSummary). Return JSON.`;
  parts.push({ text: prompt });

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: { parts },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: { type: Type.STRING },
            contact: { type: Type.STRING },
            styleSummary: { type: Type.STRING }
          }
        }
      }
    });
    return cleanJson(response.text) || { name: '', contact: '' };
  } catch (e) { return { name: '', contact: '' }; }
};

export const analyzeBrandAndProducts = async (
  brandInfo: BrandInfo,
  styleImages: UploadedImage[], 
  productImages: UploadedImage[], 
  logo: UploadedImage | null,
  contentSamples: string[]
): Promise<{ styleGuide: string; productCatalog: string; layoutRules: string; businessContext: string }> => {
  const ai = getAIClient();
  const parts: any[] = [];
  styleImages.slice(0, 3).forEach((img, i) => {
    if (img.base64) {
      parts.push({ text: `[STYLE_REF_${i}]` });
      parts.push({ inlineData: { mimeType: img.mimeType, data: img.base64 } });
    }
  });
  if (productImages.length > 0) {
    productImages.slice(0, 5).forEach((img, i) => {
      if (img.base64) {
        parts.push({ text: `[ASSET_IMAGE_${i}]` });
        parts.push({ inlineData: { mimeType: img.mimeType, data: img.base64 } });
      }
    });
  }

  const prompt = `
    Business Strategy & Designer Analysis.
    Content Samples: ${contentSamples.join('\n')}
    Determine: Business Type (Service vs Product), Layout Rules (logo placement, footer style), and Asset Strategy.
    Output JSON.
  `;
  parts.push({ text: prompt });

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview', 
      contents: { parts },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            layoutRules: { type: Type.STRING },
            productCatalog: { type: Type.STRING },
            businessContext: { type: Type.STRING }
          }
        }
      },
    });
    const result = cleanJson(response.text);
    return {
      styleGuide: brandInfo.styleSummary || "Standard",
      layoutRules: result?.layoutRules || "Standard",
      productCatalog: result?.productCatalog || "None",
      businessContext: result?.businessContext || "SERVICE"
    };
  } catch(e) { return { styleGuide: "Standard", layoutRules: "Standard", productCatalog: "None", businessContext: "SERVICE" }; }
};

export const generateRowPromptAndSelection = async (
  row: ContentRow,
  mapping: SheetMapping,
  brandStyleGuide: string,
  layoutRules: string,
  productCatalog: string,
  brandInfo: BrandInfo,
  businessContext: string,
  extraInstructions: string // New param
): Promise<{ prompt: string; selectedProductIndex: number }> => {
  const ai = getAIClient();
  const rowDataString = Object.entries(row).map(([k, v]) => `${k}: ${v}`).join(' | ');

  const textPrompt = `
    ACT AS A SENIOR ART DIRECTOR.
    
    [ROW DATA]
    ${rowDataString}

    [MAPPING]
    Main Text is in column: "${mapping.headlineColumn}"
    Visual Idea is in column: "${mapping.visualColumn}"

    [GLOBAL THEME / EXTRA INSTRUCTIONS]
    ${extraInstructions || 'No specific theme, use standard professional design.'}

    [DESIGN SYSTEM]
    Business: ${businessContext}
    Style: ${brandStyleGuide}
    Rules: ${layoutRules}
    Catalog: ${productCatalog}

    [TASK]
    1. **Asset Selection**: Pick product index (0-N) from catalog if applicable, else -1.
    2. **Prompt Generation**: 
       - Describe an elegant social media design.
       - IMPORTANT: Integrate the GLOBAL THEME (e.g., Ramadan, Summer) into the background, lighting, and decorative elements.
       - Include Headline: "${row[mapping.headlineColumn] || 'N/A'}"
       - Visual Concept: "${row[mapping.visualColumn] || 'N/A'}"
       - Unified Footer Rule: Professional bar at bottom 15% with contact: "${brandInfo.contact}".
       - Typography: Elegant, Medium Size, properly positioned.
    
    Output JSON: { "selectedProductIndex": number, "prompt": "string" }
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: { parts: [{ text: textPrompt }] },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            selectedProductIndex: { type: Type.INTEGER }, 
            prompt: { type: Type.STRING }
          }
        }
      },
    });
    const result = cleanJson(response.text);
    return { 
      prompt: result?.prompt || `Social media design for ${row[mapping.headlineColumn]}`, 
      selectedProductIndex: result?.selectedProductIndex ?? -1 
    };
  } catch (e) { 
    return { prompt: `Design: ${rowDataString}`, selectedProductIndex: -1 }; 
  }
};

export const generateSocialImage = async (
  prompt: string, 
  productImages: UploadedImage[],
  selectedProductIndex: number,
  logoImage: UploadedImage | undefined,
  personaImages: UploadedImage[], 
  locationImages: UploadedImage[],
  styleReferenceImages: UploadedImage[] = [] 
): Promise<{ imageBase64?: string; error?: string; failureReason?: 'SAFETY' | 'QUOTA' | 'MODEL' | 'UNKNOWN' }> => {
  const ai = getAIClient();
  const parts: any[] = [];
  let instructions = prompt + " [DESIGN SYSTEM: Unified Layout. Bottom 15% MUST be a clean, uniform Footer Bar. Headline Elegant, Medium Size, positioned to balance the composition.]";

  if (selectedProductIndex >= 0 && productImages[selectedProductIndex]) {
    const img = productImages[selectedProductIndex];
    parts.push({ inlineData: { mimeType: img.mimeType, data: img.base64 } });
    instructions += " [ACTION: Use this product image as the hero.]";
  } 

  if (styleReferenceImages.length > 0) {
    styleReferenceImages.slice(0, 2).forEach((img) => {
      parts.push({ inlineData: { mimeType: img.mimeType, data: img.base64 } });
    });
    instructions += ` [SYSTEM: Style References only. Ignore subjects.]`;
  }

  if (logoImage?.base64) {
    parts.push({ inlineData: { mimeType: logoImage.mimeType, data: logoImage.base64 } });
    instructions += " [SYSTEM: Insert Logo.]";
  }

  parts.push({ text: instructions });

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview', 
      contents: { parts },
      config: { imageConfig: { aspectRatio: '1:1' } }
    });
    const imgPart = response.candidates?.[0]?.content?.parts.find(p => p.inlineData);
    if (imgPart) return { imageBase64: `data:${imgPart.inlineData.mimeType};base64,${imgPart.inlineData.data}` };
    return { error: response.candidates?.[0]?.finishReason || "No image", failureReason: 'UNKNOWN' };
  } catch (error: any) {
    return { error: error.message, failureReason: 'UNKNOWN' };
  }
};
