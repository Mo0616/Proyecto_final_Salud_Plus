const express = require("express");
const bcrypt = require("bcrypt");
const { ObjectId } = require("mongodb");
const connectDB = require("../config/db");
const authRequired = require("../middleware/auth");
const router = express.Router();

// Login
router.post("/login", async (req, res) => {
    const { email, password } = req.body;
    const db = await connectDB();

    const user = await db.collection("usuarios").findOne({ email });

    if (!user) return res.status(400).json({ error: "Usuario no encontrado" });

    const validPassword = await bcrypt.compare(password, user.password);

    if (!validPassword) return res.status(400).json({ error: "Contraseña incorrecta" });

    req.session.user = {
        id: user._id,
        nombre: user.nombre,
        tipo: user.tipo,
        email: user.email
    };

    return res.json({ mensaje: "Inicio de sesión exitoso" });
});

// Registro
router.post("/register", async (req, res) => {
    const { nombre, email, password, tipo } = req.body;
    const db = await connectDB();

    const existe = await db.collection("usuarios").findOne({ email });

    if (existe) return res.status(400).json({ error: "El correo ya está registrado" });

    const hash = await bcrypt.hash(password, 10);

    await db.collection("usuarios").insertOne({
        nombre,
        email,
        password: hash,
        tipo,
        telefono: "",
        foto: ""
    });

    res.json({ mensaje: "Usuario registrado correctamente" });
});

// Logout
router.post("/logout", (req, res) => {
    req.session.destroy();
    res.json({ mensaje: "Sesión cerrada" });
});

router.get("/session", (req, res) => {
    if (!req.session.user) return res.status(401).json(null);
    res.json(req.session.user);
});

router.get("/profile", authRequired, async (req, res) => {
    const db = await connectDB();
    const user = await db
        .collection("usuarios")
        .findOne({ _id: new ObjectId(req.session.user.id) }, { projection: { password: 0 } });

    if (!user) return res.status(404).json({ error: "Usuario no encontrado" });

    res.json({
        nombre: user.nombre,
        email: user.email,
        tipo: user.tipo,
        telefono: user.telefono || "",
        foto: user.foto || ""
    });
});

router.put("/profile", authRequired, async (req, res) => {
    const { nombre, telefono, foto } = req.body;
    const db = await connectDB();
    const updates = {};

    if (nombre) updates.nombre = nombre.trim();
    if (telefono !== undefined) updates.telefono = telefono.trim();
    if (foto !== undefined) updates.foto = foto;

    if (!Object.keys(updates).length) {
        return res.status(400).json({ error: "No hay datos para actualizar." });
    }

    await db.collection("usuarios").updateOne(
        { _id: new ObjectId(req.session.user.id) },
        { $set: updates }
    );

    if (updates.nombre) req.session.user.nombre = updates.nombre;

    res.json({ mensaje: "Perfil actualizado." });
});

router.put("/profile/password", authRequired, async (req, res) => {
    const { actual, nueva } = req.body;
    if (!actual || !nueva) {
        return res.status(400).json({ error: "Debes ingresar la contraseña actual y la nueva." });
    }

    const db = await connectDB();
    const user = await db.collection("usuarios").findOne({ _id: new ObjectId(req.session.user.id) });

    const valid = await bcrypt.compare(actual, user.password);
    if (!valid) return res.status(400).json({ error: "La contraseña actual no es correcta." });

    const hash = await bcrypt.hash(nueva, 10);
    await db.collection("usuarios").updateOne(
        { _id: user._id },
        { $set: { password: hash } }
    );

    res.json({ mensaje: "Contraseña actualizada." });
});

module.exports = router;
