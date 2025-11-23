const express = require("express");
const authRequired = require("../middleware/auth");
const asyncHandler = require("../middleware/asyncHandler");
const {
    crearCita,
    listarTodas,
    listarPorPaciente,
    actualizarCita,
    eliminarCita,
    solicitarCita
} = require("../controllers/citasController");
const {
    validateCreateCita,
    validateUpdateCita,
    validateCitaId,
    validateFiltroCitas
} = require("../validators/citasValidator");

const router = express.Router();

router.post("/", authRequired, validateCreateCita, asyncHandler(crearCita));
router.post(
    "/solicitudes",
    authRequired,
    (req, res, next) => {
        if (req.session.user.tipo !== "paciente") {
            return res.status(403).json({ error: "Solo los pacientes pueden solicitar citas." });
        }
        req.body.email = req.session.user.email;
        req.body.estado = "solicitada";
        req.body.origen = "paciente";
        next();
    },
    validateCreateCita,
    asyncHandler(solicitarCita)
);

router.get(
    "/",
    authRequired,
    validateFiltroCitas,
    asyncHandler((req, res) => {
        const user = req.session.user;
        if (user.tipo === "paciente") {
            return res.status(403).json({ error: "No autorizado para ver todas las citas." });
        }
        return listarTodas(req, res);
    })
);

router.get(
    "/paciente/:email",
    authRequired,
    validateFiltroCitas,
    asyncHandler((req, res) => {
        const user = req.session.user;
        if (user.tipo === "paciente" && user.email !== req.params.email) {
            return res.status(403).json({ error: "No autorizado para consultar este paciente." });
        }
        return listarPorPaciente(req, res);
    })
);

router.put("/:id", authRequired, validateCitaId, validateUpdateCita, asyncHandler(actualizarCita));
router.delete("/:id", authRequired, validateCitaId, asyncHandler(eliminarCita));

module.exports = router;
