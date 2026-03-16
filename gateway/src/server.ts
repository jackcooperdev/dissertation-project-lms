import dotenv from "dotenv";
import { createGatewayApp } from "./app.js";

dotenv.config();

const port = Number(process.env.PORT ?? 8080);
const jwtAccessSecret = process.env.JWT_ACCESS_SECRET!;

const app = createGatewayApp({
  jwtAccessSecret
});

app.listen(port, () => {
  console.log(`[gateway] listening  on ${port}`);
});
