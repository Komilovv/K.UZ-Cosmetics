import express from "express";
import cors from "cors";
import path from "path";
import routerAdmin from "./router-admin";
import router from "./router"; 
import morgan from "morgan";
import cookieParser from "cookie-parser";
import { MORGAN_FORMAT } from "./libs/config";

import session from "express-session";
import ConnectMongoDBSession from "connect-mongodb-session";
import { T } from "./libs/types/common";

const MongoDBStore = ConnectMongoDBSession(session);
const store = new MongoDBStore({
    uri: String(process.env.MONGO_URL),
    collection: "sessions"
});
store.on("error", (err) => console.log("SESSION STORE ERROR:", err)); // Just for errors

// Entrance
const app = express();
app.use(express.static(path.join(__dirname, "public")));
app.use(express.urlencoded({extended: true}));
app.use(express.json());
app.use(cookieParser());
app.use(cors({ credentials: true, origin: "http://localhost:5173" }));
app.use(morgan(MORGAN_FORMAT));
app.use("/uploads", express.static("./uploads"));
// Sessions
app.use(
    session({
        secret: String(process.env.SESSION_SECRET),
        cookie: {maxAge: 1000*3600*7}, // 7 hours
        store: store,
        resave: false,
        saveUninitialized: false 
    })
);
app.use((req, res, next) => {
    const sessionInstance = req.session as T;
    res.locals.member = sessionInstance.member;
    next();
})
// Views
app.set("views", path.join(__dirname, "views"));
app.set("view engine", "ejs");

// Routers
app.use("/admin", routerAdmin);
app.use("/", router);

export default app;