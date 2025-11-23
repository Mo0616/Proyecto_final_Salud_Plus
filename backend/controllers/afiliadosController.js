const { ObjectId } = require("mongodb");
const connectDB = require("../config/db");

function normalizeAfiliado(afiliado) {
    return { ...afiliado, _id: afiliado._id.toString() };
}

exports.listarAfiliados = async (req, res) => {
    const db = await connectDB();
    const { q } = req.query;
    const filtro = q ? { nombre: { $regex: q, $options: "i" } } : {};

    const data = await db
        .collection("afiliados")
        .find(filtro)
        .sort({ nombre: 1 })
        .toArray();

    res.json(data.map(normalizeAfiliado));
};

exports.crearAfiliado = async (req, res) => {
    const db = await connectDB();
    const nuevoAfiliado = {
        ...req.body,
        creadoEl: new Date()
    };

    const result = await db.collection("afiliados").insertOne(nuevoAfiliado);
    res.status(201).json({
        mensaje: "Afiliado creado correctamente.",
        afiliado: normalizeAfiliado({ ...nuevoAfiliado, _id: result.insertedId })
    });
};

exports.actualizarAfiliado = async (req, res) => {
    const { id } = req.params;
    const db = await connectDB();

    const resultado = await db.collection("afiliados").updateOne(
        { _id: new ObjectId(id) },
        {
            $set: {
                ...req.body,
                actualizadoEl: new Date()
            }
        }
    );

    if (!resultado.matchedCount) {
        return res.status(404).json({ error: "Afiliado no encontrado." });
    }

    res.json({ mensaje: "Afiliado actualizado." });
};

exports.eliminarAfiliado = async (req, res) => {
    const { id } = req.params;
    const db = await connectDB();

    const resultado = await db.collection("afiliados").deleteOne({ _id: new ObjectId(id) });

    if (!resultado.deletedCount) {
        return res.status(404).json({ error: "Afiliado no encontrado." });
    }

    res.json({ mensaje: "Afiliado eliminado." });
};
