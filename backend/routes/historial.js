const express = require("express");
const multer = require("multer");
const authRequired = require("../middleware/auth");
const asyncHandler = require("../middleware/asyncHandler");
const {
    listarHistoriales,
    listarPorPaciente,
    crearHistorial,
    eliminarHistorial,
    listarDocumentos,
    agregarDocumento,
    descargarDocumento,
    eliminarDocumento
} = require("../controllers/historialController");
const {
    validateCreateHistorial,
    validateQueryHistorial,
    validateHistorialId,
    validateDocumentoId
} = require("../validators/historialValidator");

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 }
});

const router = express.Router();

router.get("/", authRequired, validateQueryHistorial, asyncHandler(listarHistoriales));
router.get(
    "/paciente/:email",
    authRequired,
    validateQueryHistorial,
    asyncHandler(listarPorPaciente)
);
router.post("/", authRequired, validateCreateHistorial, asyncHandler(crearHistorial));
router.delete("/:id", authRequired, validateHistorialId, asyncHandler(eliminarHistorial));

router.get(
    "/:id/documentos",
    authRequired,
    validateHistorialId,
    asyncHandler(listarDocumentos)
);
router.post(
    "/:id/documentos",
    authRequired,
    validateHistorialId,
    upload.single("archivo"),
    asyncHandler(agregarDocumento)
);
router.get(
    "/documentos/:docId",
    authRequired,
    validateDocumentoId,
    asyncHandler(descargarDocumento)
);
router.delete(
    "/:id/documentos/:docId",
    authRequired,
    validateHistorialId,
    validateDocumentoId,
    asyncHandler(eliminarDocumento)
);

module.exports = router;
