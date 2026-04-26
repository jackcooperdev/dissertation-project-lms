import express from "express";
import { LocalizationService } from "../application/localization-service.js";
import { requireInternalService } from "../security/require-gateway.js";

export function createApp(opts?: { localizationService?: LocalizationService }) {
  const app = express();
  app.use(express.json());

  app.use(
    requireInternalService({
      serviceSecret: process.env.SERVICE_JWT_SECRET!,
      serviceName: "localization-service"
    })
  );

  const localization =
    opts?.localizationService ?? new LocalizationService();

  app.post("/", async (req, res) => {
    const { text, targetLang } = req.body;
    console.log("BODY:", req.body);

    try {
      const result = await localization.translate(text, targetLang);
      res.json(result);
    } catch (e: any) {
        console.log(e)
      res.status(400).json({ message: e.message });
    }
  });

  return app;
}
