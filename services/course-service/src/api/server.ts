import mongoose from "mongoose";
import dotenv from "dotenv";
import { createApp } from "./app.js";

dotenv.config();

async function main() {
  const port = Number(process.env.PORT || 3000);
  const mongoUri = process.env.MONGODB_URI!;

  await mongoose.connect(mongoUri);

  const app = createApp();
  app.listen(port, () =>
    console.log(`[course-service] listening on ${port}`)
  );
}

main().catch(console.error);
