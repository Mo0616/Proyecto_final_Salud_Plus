const connectDB = require("../config/db");

function normalizeId(doc) {
    return { ...doc, _id: doc._id.toString() };
}

exports.obtenerResumen = async (req, res) => {
    const db = await connectDB();

    const hoy = new Date().toISOString().slice(0, 10);

    const [
        totalAfiliados,
        totalCitas,
        citasPorEstadoAgg,
        ultimosAfiliados,
        proximasCitas
    ] = await Promise.all([
        db.collection("afiliados").countDocuments(),
        db.collection("citas").countDocuments(),
        db.collection("citas")
            .aggregate([{ $group: { _id: "$estado", total: { $sum: 1 } } }])
            .toArray(),
        db.collection("afiliados")
            .find()
            .sort({ creadoEl: -1 })
            .limit(5)
            .toArray(),
        db.collection("citas")
            .find({ fecha: { $gte: hoy } })
            .sort({ fecha: 1, hora: 1 })
            .limit(5)
            .toArray()
    ]);

    const citasPorEstado = { pendiente: 0, confirmada: 0, cancelada: 0 };
    citasPorEstadoAgg.forEach(item => {
        citasPorEstado[item._id] = item.total;
    });

    res.json({
        totalAfiliados,
        totalCitas,
        citasPorEstado,
        ultimosAfiliados: ultimosAfiliados.map(normalizeId),
        proximasCitas: proximasCitas.map(normalizeId)
    });
};
