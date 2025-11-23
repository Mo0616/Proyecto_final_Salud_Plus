const express = require("express");
const authRequired = require("../middleware/auth");
const asyncHandler = require("../middleware/asyncHandler");
const { obtenerResumen } = require("../controllers/statsController");

const router = express.Router();

router.get("/overview", authRequired, asyncHandler((req, res) => {
    const user = req.session.user;
    if (user.tipo === "paciente") {
        return res.status(403).json({ error: "No autorizado para ver estadísticas globales." });
    }
    return obtenerResumen(req, res);
}));

module.exports = router;
