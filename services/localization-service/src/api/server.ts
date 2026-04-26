import mongoose from "mongoose"
import dotenv from "dotenv"
import {createApp} from "./app.js";

dotenv.config()

async function main() {
    const port = Number(process.env.PORT || 3000);
    const mongoURI = process.env.MONGODB_URI!;

    await mongoose.connect(mongoURI)

    const app = createApp();
    app.listen(port, () =>
    console.log(`[localization-service] listening on ${port}`)
    );
}

main().catch(console.error);