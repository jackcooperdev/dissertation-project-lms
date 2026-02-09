import mongoose from "mongoose";
import dotenv from "dotenv";
import { createApp } from "./app.js";
import * as morgan from "morgan";

dotenv.config();

async function main() {
  const port = Number(process.env.PORT || 3000);
  const mongoUri = process.env.MONGODB_URI!;
  const jwtAccessSecret = process.env.JWT_ACCESS_SECRET!;
  const jwtRefreshSecret = process.env.JWT_REFRESH_SECRET!;

  await mongoose.connect(mongoUri);

  const app = createApp({ jwtAccessSecret, jwtRefreshSecret });
  app.listen(port, () =>
    console.log(`[auth-service] listening on ${port}`)
  );
}

main().catch(console.error);
