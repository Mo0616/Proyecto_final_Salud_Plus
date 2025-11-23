const Joi = require("joi");
const { ObjectId } = require("mongodb");

const dateSchema = Joi.string()
    .pattern(/^\d{4}-\d{2}-\d{2}$/)
    .message("La fecha debe tener el formato YYYY-MM-DD");

const baseSchema = Joi.object({
    pacienteEmail: Joi.string().email().trim(),
    titulo: Joi.string().trim().min(3).max(120),
    descripcion: Joi.string().trim().min(10).max(800),
    diagnostico: Joi.string().trim().allow("", null),
    tratamiento: Joi.string().trim().allow("", null),
    fecha: dateSchema
});

function validate(schema, property = "body") {
    return (req, res, next) => {
        const { error, value } = schema.validate(req[property], {
            abortEarly: false,
            stripUnknown: true
        });

        if (error) {
            return res.status(400).json({ error: error.details.map(d => d.message).join(", ") });
        }

        req[property] = value;
        next();
    };
}

function validateObjectIdParam(param = "id") {
    return (req, res, next) => {
        const value = req.params[param];
        if (!ObjectId.isValid(value)) {
            return res.status(400).json({ error: "El identificador es inválido." });
        }
        next();
    };
}

exports.validateCreateHistorial = validate(
    baseSchema.fork(
        ["pacienteEmail", "titulo", "descripcion", "fecha"],
        schema => schema.required()
    )
);

exports.validateQueryHistorial = validate(
    Joi.object({
        paciente: Joi.string().email().trim().optional(),
        desde: dateSchema.optional(),
        hasta: dateSchema.optional(),
        q: Joi.string().trim().optional()
    }),
    "query"
);

exports.validateHistorialId = validateObjectIdParam("id");
exports.validateDocumentoId = validateObjectIdParam("docId");
