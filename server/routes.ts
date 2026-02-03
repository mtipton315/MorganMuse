import type { Express, Request, Response } from "express";
import { createServer, type Server } from "node:http";
import multer from "multer";

const upload = multer({ storage: multer.memoryStorage() });

interface USDAFoodNutrient {
  nutrientId: number;
  nutrientName: string;
  value: number;
  unitName: string;
}

interface USDAFood {
  fdcId: number;
  description: string;
  brandOwner?: string;
  brandName?: string;
  foodNutrients: USDAFoodNutrient[];
  servingSize?: number;
  servingSizeUnit?: string;
}

interface USDASearchResponse {
  foods: USDAFood[];
  totalHits: number;
}

interface NormalizedFood {
  id: string;
  name: string;
  brand: string;
  servingLabel: string;
  gramsPerServing: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  source: "usda";
}

function getNutrientValue(nutrients: USDAFoodNutrient[], nutrientId: number): number {
  const nutrient = nutrients.find((n) => n.nutrientId === nutrientId);
  return nutrient ? Math.round(nutrient.value * 10) / 10 : 0;
}

function normalizeUSDAFood(food: USDAFood): NormalizedFood {
  const nutrients = food.foodNutrients || [];
  
  return {
    id: `usda_${food.fdcId}`,
    name: food.description,
    brand: food.brandOwner || food.brandName || "",
    servingLabel: "100 g",
    gramsPerServing: 100,
    calories: getNutrientValue(nutrients, 1008),
    protein: getNutrientValue(nutrients, 1003),
    carbs: getNutrientValue(nutrients, 1005),
    fat: getNutrientValue(nutrients, 1004),
    source: "usda",
  };
}

interface MulterRequest extends Request {
  file?: Express.Multer.File;
}

interface ParsedNutrition {
  calories?: number;
  protein?: number;
  carbs?: number;
  fat?: number;
  servingSize?: string;
  gramsPerServing?: number;
}

function parseNutritionFromText(rawText: string): ParsedNutrition {
  const result: ParsedNutrition = {};
  const text = rawText.toLowerCase();

  // Parse calories - look for various patterns
  const caloriesPatterns = [
    /calories\s*[:.]?\s*(\d+)/i,
    /calories\s+(\d+)/i,
    /(\d+)\s*calories/i,
    /amount per serving\s*[\n\r]+\s*calories\s*(\d+)/i,
  ];
  for (const pattern of caloriesPatterns) {
    const match = rawText.match(pattern);
    if (match) {
      result.calories = parseInt(match[1]);
      break;
    }
  }

  // Parse protein
  const proteinPatterns = [
    /protein\s*[:.]?\s*(\d+(?:\.\d+)?)\s*g?/i,
    /protein\s+(\d+(?:\.\d+)?)/i,
  ];
  for (const pattern of proteinPatterns) {
    const match = rawText.match(pattern);
    if (match) {
      result.protein = parseFloat(match[1]);
      break;
    }
  }

  // Parse total fat
  const fatPatterns = [
    /total\s+fat\s*[:.]?\s*(\d+(?:\.\d+)?)\s*g?/i,
    /fat\s*[:.]?\s*(\d+(?:\.\d+)?)\s*g?/i,
  ];
  for (const pattern of fatPatterns) {
    const match = rawText.match(pattern);
    if (match) {
      result.fat = parseFloat(match[1]);
      break;
    }
  }

  // Parse total carbohydrate
  const carbPatterns = [
    /total\s+carbohydrate\s*[:.]?\s*(\d+(?:\.\d+)?)\s*g?/i,
    /total\s+carb\s*[:.]?\s*(\d+(?:\.\d+)?)\s*g?/i,
    /carbohydrate\s*[:.]?\s*(\d+(?:\.\d+)?)\s*g?/i,
    /carbs?\s*[:.]?\s*(\d+(?:\.\d+)?)\s*g?/i,
  ];
  for (const pattern of carbPatterns) {
    const match = rawText.match(pattern);
    if (match) {
      result.carbs = parseFloat(match[1]);
      break;
    }
  }

  // Parse serving size
  const servingPatterns = [
    /serving\s+size\s*[:.]?\s*([^\n\r]+)/i,
    /serv\.?\s*size\s*[:.]?\s*([^\n\r]+)/i,
  ];
  for (const pattern of servingPatterns) {
    const match = rawText.match(pattern);
    if (match) {
      result.servingSize = match[1].trim().substring(0, 50);
      break;
    }
  }

  // Parse grams from serving size if present
  const gramsMatch = rawText.match(/(\d+)\s*g(?:rams?)?\s*(?:\(|per|$)/i);
  if (gramsMatch) {
    result.gramsPerServing = parseInt(gramsMatch[1]);
  }

  return result;
}

async function performOCRWithGoogleVision(imageBuffer: Buffer, apiKey: string): Promise<string> {
  const base64Image = imageBuffer.toString("base64");
  
  const requestBody = {
    requests: [
      {
        image: {
          content: base64Image,
        },
        features: [
          {
            type: "TEXT_DETECTION",
            maxResults: 1,
          },
        ],
      },
    ],
  };

  const response = await fetch(
    `https://vision.googleapis.com/v1/images:annotate?key=${apiKey}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestBody),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    console.error("Google Vision API error:", response.status, errorText);
    throw new Error(`Google Vision API error: ${response.status}`);
  }

  const data = await response.json();
  
  if (data.responses && data.responses[0] && data.responses[0].fullTextAnnotation) {
    return data.responses[0].fullTextAnnotation.text;
  }
  
  if (data.responses && data.responses[0] && data.responses[0].textAnnotations && data.responses[0].textAnnotations[0]) {
    return data.responses[0].textAnnotations[0].description;
  }

  return "";
}

export async function registerRoutes(app: Express): Promise<Server> {
  app.post(
    "/api/ocr/nutrition-label",
    upload.single("image"),
    async (req: MulterRequest, res: Response) => {
      try {
        if (!req.file) {
          return res.status(400).json({ error: "No image provided", rawText: "" });
        }

        const googleVisionApiKey = process.env.GOOGLE_CLOUD_VISION_API_KEY;
        
        if (!googleVisionApiKey) {
          console.error("GOOGLE_CLOUD_VISION_API_KEY not configured");
          return res.status(500).json({ 
            error: "OCR service not configured", 
            rawText: "",
            ocrStatus: "failed",
          });
        }

        let rawText = "";
        try {
          rawText = await performOCRWithGoogleVision(req.file.buffer, googleVisionApiKey);
        } catch (ocrError) {
          console.error("OCR processing failed:", ocrError);
          return res.json({
            rawText: "",
            ocrStatus: "failed",
            error: "Failed to read text from image",
          });
        }

        // Check if we got enough text
        if (!rawText || rawText.length < 30) {
          return res.json({
            rawText: rawText || "",
            ocrStatus: "insufficient",
            error: "Could not read enough text from this image",
          });
        }

        // Parse nutrition values from the OCR text
        const parsed = parseNutritionFromText(rawText);
        
        // Check if we parsed enough values
        const hasCalories = parsed.calories !== undefined;
        const macroCount = [parsed.protein, parsed.carbs, parsed.fat].filter(v => v !== undefined).length;
        
        if (!hasCalories && macroCount < 2) {
          return res.json({
            rawText,
            ocrStatus: "parse_failed",
            error: "Could not find nutrition values in this image",
            parsed,
          });
        }

        res.json({
          rawText,
          ocrStatus: "success",
          ...parsed,
        });
      } catch (error) {
        console.error("OCR processing error:", error);
        res.status(500).json({ 
          error: "Failed to process nutrition label",
          rawText: "",
          ocrStatus: "failed",
        });
      }
    }
  );

  app.get("/health", (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.get("/api/search/usda", async (req: Request, res: Response) => {
    try {
      const query = req.query.q as string;
      
      if (!query || query.trim().length === 0) {
        return res.status(400).json({ error: "Query parameter 'q' is required" });
      }

      const apiKey = process.env.USDA_API_KEY;
      if (!apiKey) {
        console.error("USDA_API_KEY not configured");
        return res.status(500).json({ error: "USDA API not configured" });
      }

      const url = new URL("https://api.nal.usda.gov/fdc/v1/foods/search");
      url.searchParams.set("api_key", apiKey);
      url.searchParams.set("query", query.trim());
      url.searchParams.set("pageSize", "25");
      url.searchParams.set("dataType", "Branded,SR Legacy,Foundation");

      const response = await fetch(url.toString());
      
      if (!response.ok) {
        console.error("USDA API error:", response.status, response.statusText);
        return res.status(502).json({ error: "Failed to fetch from USDA API" });
      }

      const data = (await response.json()) as USDASearchResponse;
      const foods = (data.foods || []).map(normalizeUSDAFood);

      res.json(foods);
    } catch (error) {
      console.error("USDA search error:", error);
      res.status(500).json({ error: "Failed to search USDA database" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
