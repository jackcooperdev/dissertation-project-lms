import { createGatewayApp } from "./app.js";
import mongoose from "mongoose";
const jwtAccessSecret = process.env.JWT_ACCESS_SECRET!;

async function main() {
  const port = Number(process.env.PORT || 8080);
  const mongoURI = process.env.MONGODB_URI!;

  await mongoose.connect(mongoURI)

  const app = await createGatewayApp({
    jwtAccessSecret
  });

  app.listen(port, () => console.log(`[gateway] listening on ${port}`));
}

main().catch(console.error);
