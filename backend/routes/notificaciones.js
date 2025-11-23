const express = require("express");
const authRequired = require("../middleware/auth");
const asyncHandler = require("../middleware/asyncHandler");
const {
    listarNotificaciones,
    marcarLeida
} = require("../controllers/notificacionesController");

const router = express.Router();

router.get("/", authRequired, asyncHandler(listarNotificaciones));
router.patch("/:id/leida", authRequired, asyncHandler(marcarLeida));

module.exports = router;
