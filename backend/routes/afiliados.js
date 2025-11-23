const express = require("express");
const authRequired = require("../middleware/auth");
const asyncHandler = require("../middleware/asyncHandler");
const {
    listarAfiliados,
    crearAfiliado,
    actualizarAfiliado,
    eliminarAfiliado
} = require("../controllers/afiliadosController");
const {
    validateCreateAfiliado,
    validateUpdateAfiliado,
    validateAfiliadoId
} = require("../validators/afiliadosValidator");

const router = express.Router();

router.get("/", authRequired, asyncHandler(listarAfiliados));
router.post("/", authRequired, validateCreateAfiliado, asyncHandler(crearAfiliado));
router.put("/:id", authRequired, validateAfiliadoId, validateUpdateAfiliado, asyncHandler(actualizarAfiliado));
router.delete("/:id", authRequired, validateAfiliadoId, asyncHandler(eliminarAfiliado));

module.exports = router;
