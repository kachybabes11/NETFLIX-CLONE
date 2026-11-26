import express from "express"
import "dotenv/config"

import connectDB from "./config/db.js"
import authRoutes from "./routes/auth.route.js"

const app = express();
const PORT = process.env.PORT


app.use(express.json());



app.use("api/v1/auth", authRoutes);


const startServer = async () => {
    await connectBD();
    app.listen(PORT, ()=>{
        `Server running on port ${PORT}`
    })
};

startServer()