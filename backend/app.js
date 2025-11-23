const express = require("express");
const session = require("express-session");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const helmet = require("helmet");
const connectDB = require("./config/db");

const authRoutes = require("./routes/auth");
const afiliadosRoutes = require("./routes/afiliados");
const citasRoutes = require("./routes/citas");
const historialRoutes = require("./routes/historial");
const statsRoutes = require("./routes/stats");
const notificacionesRoutes = require("./routes/notificaciones");
const errorHandler = require("./middleware/errorHandler");

const app = express();

app.use(
    cors({
        origin: "http://localhost:8080",
        credentials: true
    })
);

app.use(helmet());
app.use(express.json());
app.use(cookieParser());

app.use(
    session({
        secret: "claveultrasegura",
        resave: false,
        saveUninitialized: false,
        cookie: {
            secure: false,
            httpOnly: true,
            sameSite: "strict",
            maxAge: 24 * 60 * 60 * 1000
        }
    })
);

connectDB();

app.use("/auth", authRoutes);
app.use("/afiliados", afiliadosRoutes);
app.use("/citas", citasRoutes);
app.use("/historiales", historialRoutes);
app.use("/stats", statsRoutes);
app.use("/notificaciones", notificacionesRoutes);

app.use(errorHandler);

app.listen(3000, () => {
    console.log("🚀 Backend SaludPlus corriendo en puerto 3000");
});
