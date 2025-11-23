const { ObjectId } = require("mongodb");
const connectDB = require("../config/db");

function normalize(notificacion) {
    return { ...notificacion, _id: notificacion._id.toString() };
}

exports.crearNotificacion = async ({ usuarioEmail, tipo, mensaje, meta = {} }) => {
    const db = await connectDB();
    const notif = {
        usuarioEmail,
        tipo,
        mensaje,
        meta,
        leido: false,
        fecha: new Date()
    };
    await db.collection("notificaciones").insertOne(notif);
};

exports.listarNotificaciones = async (req, res) => {
    const user = req.session.user;
    const db = await connectDB();
    const data = await db
        .collection("notificaciones")
        .find({ usuarioEmail: user.email })
        .sort({ fecha: -1 })
        .limit(20)
        .toArray();
    res.json(data.map(normalize));
};

exports.marcarLeida = async (req, res) => {
    const user = req.session.user;
    const { id } = req.params;
    const db = await connectDB();

    const resultado = await db.collection("notificaciones").updateOne(
        { _id: new ObjectId(id), usuarioEmail: user.email },
        { $set: { leido: true } }
    );

    if (!resultado.matchedCount) {
        return res.status(404).json({ error: "Notificación no encontrada." });
    }

    res.json({ mensaje: "Notificación marcada como leída." });
};
