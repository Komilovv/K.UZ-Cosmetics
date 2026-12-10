import dns from "dns";
dns.setServers(["8.8.8.8", "8.8.4.4"]);
import dotenv from "dotenv";
dotenv.config();
import mongoose from "mongoose";
import app from "./app"  

// TCP connection
mongoose.connect(process.env.MONGO_URL as string, {})
.then((data) => {
    console.log("Successfully connected to MongoDB!");
    const PORT = process.env.PORT ?? 3001;
    app.listen(PORT, () => {
        console.info("The server is runningon port:", PORT);
        console.info(`Admin project on http://localhost:${PORT}/admin \n`);
    });
})
.catch((err) => {
    console.log("Error on connection:", err);
}); 