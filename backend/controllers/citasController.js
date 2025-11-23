const { ObjectId } = require("mongodb");
const connectDB = require("../config/db");
const { crearNotificacion } = require("./notificacionesController");

const ESTADOS_VALIDOS = ["pendiente", "confirmada", "cancelada", "solicitada"];

function normalizeCita(cita) {
    return { ...cita, _id: cita._id.toString() };
}

function buildFiltroCitas(query = {}) {
    const filtro = {};
    if (query.fecha) filtro.fecha = query.fecha;
    if (query.estado && ESTADOS_VALIDOS.includes(query.estado)) filtro.estado = query.estado;
    if (query.medico) filtro.medico = query.medico;
    if (query.paciente) filtro.email = query.paciente;
    return filtro;
}

exports.crearCita = async (req, res) => {
    const { email, medico, fecha, hora, estado = "pendiente", origen = "medico" } = req.body;

    const db = await connectDB();
    const cita = {
        email: email.trim(),
        medico: medico.trim(),
        fecha,
        hora,
        estado,
        origen,
        creadaEl: new Date()
    };

    const result = await db.collection("citas").insertOne(cita);

    res.status(201).json({
        mensaje: "Cita creada correctamente.",
        cita: normalizeCita({ ...cita, _id: result.insertedId })
    });
};

exports.listarTodas = async (req, res) => {
    const db = await connectDB();
    const filtro = buildFiltroCitas(req.query);

    const data = await db
        .collection("citas")
        .find(filtro)
        .sort({ fecha: 1, hora: 1 })
        .toArray();

    res.json(data.map(normalizeCita));
};

exports.listarPorPaciente = async (req, res) => {
    const { email } = req.params;
    const db = await connectDB();
    const filtro = {
        ...buildFiltroCitas(req.query),
        email
    };

    const data = await db
        .collection("citas")
        .find(filtro)
        .sort({ fecha: 1, hora: 1 })
        .toArray();

    res.json(data.map(normalizeCita));
};

exports.actualizarCita = async (req, res) => {
    const { id } = req.params;
    const db = await connectDB();

    const cita = await db.collection("citas").findOne({ _id: new ObjectId(id) });
    if (!cita) {
        return res.status(404).json({ error: "Cita no encontrada." });
    }

    const camposPermitidos = ["fecha", "hora", "estado"];
    const actualizacion = {};
    camposPermitidos.forEach(campo => {
        if (req.body[campo] !== undefined) {
            actualizacion[campo] = req.body[campo];
        }
    });

    if (!Object.keys(actualizacion).length) {
        return res.status(400).json({ error: "No se enviaron cambios para actualizar." });
    }

    await db.collection("citas").updateOne(
        { _id: new ObjectId(id) },
        { $set: actualizacion }
    );

    if (actualizacion.estado && actualizacion.estado !== cita.estado) {
        await crearNotificacion({
            usuarioEmail: cita.email,
            tipo: "cita",
            mensaje: `Tu cita con ${cita.medico} ha sido ${actualizacion.estado}.`,
            meta: { citaId: id, estado: actualizacion.estado }
        });
    }

    res.json({ mensaje: "Cita actualizada." });
};

exports.eliminarCita = async (req, res) => {
    const { id } = req.params;
    const db = await connectDB();

    const resultado = await db.collection("citas").deleteOne({ _id: new ObjectId(id) });

    if (!resultado.deletedCount) {
        return res.status(404).json({ error: "Cita no encontrada." });
    }

    res.json({ mensaje: "Cita eliminada." });
};

exports.ESTADOS_VALIDOS = ESTADOS_VALIDOS;

exports.solicitarCita = async (req, res) => {
    const user = req.session.user;
    if (user.tipo !== "paciente") {
        return res.status(403).json({ error: "Solo los pacientes pueden solicitar citas." });
    }

    const { medico, fecha, hora } = req.body;
    const db = await connectDB();

    const cita = {
        email: user.email,
        medico: medico.trim(),
        fecha,
        hora,
        estado: "solicitada",
        origen: "paciente",
        creadaEl: new Date()
    };

    const result = await db.collection("citas").insertOne(cita);
    await crearNotificacion({
        usuarioEmail: medico.trim(),
        tipo: "cita",
        mensaje: `${user.nombre || user.email} solicitó una cita para el ${fecha} a las ${hora}.`,
        meta: { citaId: result.insertedId, paciente: user.email }
    });

    res.status(201).json({
        mensaje: "Solicitud enviada. Un médico confirmará la cita.",
        cita: normalizeCita({ ...cita, _id: result.insertedId })
    });
};
