import dns from "node:dns"
import express from "express"
import "dotenv/config"
import cookieParser from "cookie-parser"
import path from "node:path"
import { fileURLToPath } from "node:url"

import { connectDB } from "./config/db.js"
import authRoutes from "./routes/auth.route.js"
import contentRoutes from "./routes/content.route.js";
import searchRoutes from "./routes/search.route.js";

const app = express();
const PORT = process.env.PORT || 5000
const publicDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../public")

dns.setServers(["8.8.8.8", "1.1.1.1"])

app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());
app.use(express.static(publicDirectory));

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/content", contentRoutes);
app.use("/api/v1/search", searchRoutes);

app.use((error, _req, res, _next) => {
    console.error(error.stack || error.message || error);
    return res.status(error.status || 500).json({
        success: false,
        message: error.status === 502 ? "TMDB request failed." : "Internal server error."
    });
});


const startServer = async () => {
    await connectDB();
    app.listen(PORT, ()=>{
        console.log(`Server running on port ${PORT}`)
    })
};

startServer()