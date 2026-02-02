import type { Express, Request, Response } from "express";
import { createServer, type Server } from "node:http";
import multer from "multer";

const upload = multer({ storage: multer.memoryStorage() });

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

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ status: "ok" });
  });

  const httpServer = createServer(app);

  return httpServer;
}
