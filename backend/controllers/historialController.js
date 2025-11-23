const { ObjectId, GridFSBucket } = require("mongodb");
const { Readable } = require("stream");
const connectDB = require("../config/db");
const { crearNotificacion } = require("./notificacionesController");

function normalize(entry) {
    return {
        ...entry,
        _id: entry._id.toString(),
        documentos: (entry.documentos || []).map(doc => ({
            ...doc,
            docId: doc.docId?.toString()
        }))
    };
}

function buildFiltro(query = {}) {
    const filtro = {};
    if (query.paciente) filtro.pacienteEmail = query.paciente;
    if (query.desde || query.hasta) {
        filtro.fecha = {};
        if (query.desde) filtro.fecha.$gte = query.desde;
        if (query.hasta) filtro.fecha.$lte = query.hasta;
    }
    if (query.q) {
        filtro.$or = [
            { titulo: { $regex: query.q, $options: "i" } },
            { descripcion: { $regex: query.q, $options: "i" } },
            { diagnostico: { $regex: query.q, $options: "i" } }
        ];
    }
    return filtro;
}

function bucket(db) {
    return new GridFSBucket(db, { bucketName: "historialDocs" });
}

async function obtenerHistorial(db, id) {
    return db.collection("historiales").findOne({ _id: new ObjectId(id) });
}

function autorizar(user, historial) {
    if (!historial) {
        const err = new Error("Registro no encontrado.");
        err.status = 404;
        throw err;
    }
    if (user.tipo === "paciente" && user.email !== historial.pacienteEmail) {
        const err = new Error("No autorizado para esta acción.");
        err.status = 403;
        throw err;
    }
}

exports.listarHistoriales = async (req, res) => {
    const user = req.session.user;
    if (user.tipo !== "medico") {
        return res.status(403).json({ error: "Solo los médicos pueden consultar todos los historiales." });
    }

    const db = await connectDB();
    const filtro = buildFiltro(req.query);

    const data = await db
        .collection("historiales")
        .find(filtro)
        .sort({ fecha: -1, creadoEl: -1 })
        .toArray();

    res.json(data.map(normalize));
};

exports.listarPorPaciente = async (req, res) => {
    const user = req.session.user;
    const { email } = req.params;

    if (user.tipo === "paciente" && user.email !== email) {
        return res.status(403).json({ error: "No autorizado para consultar este historial." });
    }

    const db = await connectDB();
    const filtro = buildFiltro({ ...req.query, paciente: email });

    const data = await db
        .collection("historiales")
        .find(filtro)
        .sort({ fecha: -1, creadoEl: -1 })
        .toArray();

    res.json(data.map(normalize));
};

exports.crearHistorial = async (req, res) => {
    const user = req.session.user;
    if (user.tipo !== "medico") {
        return res.status(403).json({ error: "Solo los médicos pueden crear historiales." });
    }

    const db = await connectDB();
    const registro = {
        ...req.body,
        medicoEmail: user.email,
        medicoNombre: user.nombre,
        creadoEl: new Date(),
        documentos: []
    };

    const result = await db.collection("historiales").insertOne(registro);

    await crearNotificacion({
        usuarioEmail: registro.pacienteEmail,
        tipo: "historial",
        mensaje: `Se añadió un nuevo registro clínico: "${registro.titulo}".`,
        meta: { pacienteEmail: registro.pacienteEmail }
    });

    res.status(201).json({
        mensaje: "Registro añadido al historial.",
        historial: normalize({ ...registro, _id: result.insertedId })
    });
};

exports.eliminarHistorial = async (req, res) => {
    const user = req.session.user;
    if (user.tipo !== "medico") {
        return res.status(403).json({ error: "Solo los médicos pueden eliminar historiales." });
    }

    const { id } = req.params;
    const db = await connectDB();

    const resultado = await db.collection("historiales").deleteOne({ _id: new ObjectId(id) });

    if (!resultado.deletedCount) {
        return res.status(404).json({ error: "Registro no encontrado." });
    }

    res.json({ mensaje: "Registro eliminado." });
};

exports.listarDocumentos = async (req, res) => {
    const db = await connectDB();
    const historial = await obtenerHistorial(db, req.params.id);
    autorizar(req.session.user, historial);

    res.json(
        (historial.documentos || []).map(doc => ({
            ...doc,
            docId: doc.docId?.toString()
        }))
    );
};

exports.agregarDocumento = async (req, res) => {
    const user = req.session.user;
    const db = await connectDB();
    const historial = await obtenerHistorial(db, req.params.id);
    autorizar(user, historial);

    if (!req.file) {
        return res.status(400).json({ error: "El archivo es obligatorio." });
    }

    const uploadStream = bucket(db).openUploadStream(req.file.originalname, {
        contentType: req.file.mimetype,
        metadata: {
            historialId: historial._id,
            subidoPor: user.email
        }
    });

    await new Promise((resolve, reject) => {
        Readable.from(req.file.buffer).pipe(uploadStream).on("finish", resolve).on("error", reject);
    });

    const documento = {
        docId: uploadStream.id,
        nombre: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size,
        subidoPor: user.email,
        fecha: new Date()
    };

    await db.collection("historiales").updateOne(
        { _id: historial._id },
        { $push: { documentos: documento } }
    );

    await crearNotificacion({
        usuarioEmail: historial.pacienteEmail,
        tipo: "historial",
        mensaje: `Se adjuntó un nuevo documento a tu registro: "${documento.nombre}".`,
        meta: { pacienteEmail: historial.pacienteEmail }
    });

    res.status(201).json({
        mensaje: "Documento agregado.",
        documento: { ...documento, docId: documento.docId.toString() }
    });
};

exports.descargarDocumento = async (req, res) => {
    const db = await connectDB();
    const docId = new ObjectId(req.params.docId);
    const files = bucket(db).find({ _id: docId });
    const fileInfo = await files.next();

    if (!fileInfo) {
        return res.status(404).json({ error: "Documento no encontrado." });
    }

    const historial = await db
        .collection("historiales")
        .findOne({ _id: fileInfo.metadata?.historialId });
    autorizar(req.session.user, historial);

    res.set("Content-Type", fileInfo.contentType || "application/octet-stream");
    res.set("Content-Disposition", `attachment; filename="${encodeURIComponent(fileInfo.filename)}"`);

    const downloadStream = bucket(db).openDownloadStream(docId);
    downloadStream.on("error", () => res.status(500).end());
    downloadStream.pipe(res);
};

exports.eliminarDocumento = async (req, res) => {
    const user = req.session.user;
    if (user.tipo !== "medico") {
        return res.status(403).json({ error: "Solo los médicos pueden eliminar documentos." });
    }

    const db = await connectDB();
    const docId = new ObjectId(req.params.docId);
    const files = bucket(db).find({ _id: docId });
    const fileInfo = await files.next();

    if (!fileInfo) {
        return res.status(404).json({ error: "Documento no encontrado." });
    }

    await bucket(db).delete(docId);
    await db.collection("historiales").updateOne(
        { _id: fileInfo.metadata?.historialId },
        { $pull: { documentos: { docId } } }
    );

    res.json({ mensaje: "Documento eliminado." });
};
