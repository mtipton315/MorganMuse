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

export async function registerRoutes(app: Express): Promise<Server> {
  app.post(
    "/api/ocr/nutrition-label",
    upload.single("image"),
    async (req: MulterRequest, res: Response) => {
      try {
        if (!req.file) {
          return res.status(400).json({ error: "No image provided" });
        }

        const result = {
          name: "Scanned Food Item",
          brand: "",
          servingSize: "1 serving",
          gramsPerServing: 100,
          calories: 150,
          protein: 8,
          carbs: 20,
          fat: 5,
        };

        res.json(result);
      } catch (error) {
        console.error("OCR processing error:", error);
        res.status(500).json({ error: "Failed to process nutrition label" });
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
