const Joi = require("joi");
const { ObjectId } = require("mongodb");

const ESTADOS = ["pendiente", "confirmada", "cancelada", "solicitada"];

const dateSchema = Joi.string()
    .pattern(/^\d{4}-\d{2}-\d{2}$/)
    .message("La fecha debe tener el formato YYYY-MM-DD");

const timeSchema = Joi.string()
    .pattern(/^\d{2}:\d{2}$/)
    .message("La hora debe tener el formato HH:MM");

const baseSchema = Joi.object({
    email: Joi.string().email().trim(),
    medico: Joi.string().email().trim(),
    fecha: dateSchema,
    hora: timeSchema,
    estado: Joi.string().valid(...ESTADOS),
    origen: Joi.string().valid("medico", "paciente").optional()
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

function validateObjectIdParam(req, res, next) {
    const { id } = req.params;
    if (id && !ObjectId.isValid(id)) {
        return res.status(400).json({ error: "El identificador es inválido." });
    }
    next();
}

exports.validateCreateCita = validate(
    baseSchema.fork(["email", "medico", "fecha", "hora"], schema => schema.required())
);

exports.validateUpdateCita = validate(baseSchema.min(1));

exports.validateFiltroCitas = validate(
    Joi.object({
        fecha: dateSchema.optional(),
        estado: Joi.string().valid(...ESTADOS).optional(),
        medico: Joi.string().email().trim().optional(),
        paciente: Joi.string().email().trim().optional()
    }),
    "query"
);

exports.validateCitaId = validateObjectIdParam;
