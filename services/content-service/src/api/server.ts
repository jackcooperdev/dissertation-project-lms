import mongoose from "mongoose"
import {createApp} from "./app.js";


async function main() {
    const port = Number(process.env.PORT || 3000);
    const mongoURI = process.env.MONGODB_URI!;

    await mongoose.connect(mongoURI)

    const app = createApp();
    app.listen(port, () => console.log(`[content-service] listening on ${port}`));
}

main().catch(console.error);