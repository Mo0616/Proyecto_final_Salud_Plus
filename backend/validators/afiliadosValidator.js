const Joi = require("joi");
const { ObjectId } = require("mongodb");

const baseSchema = Joi.object({
    nombre: Joi.string().trim().min(3).max(80),
    documento: Joi.string().trim().min(5).max(30),
    telefono: Joi.string().trim().min(7).max(20)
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
    if (!ObjectId.isValid(id)) {
        return res.status(400).json({ error: "El identificador es inválido." });
    }
    next();
}

exports.validateCreateAfiliado = validate(
    baseSchema.fork(["nombre", "documento", "telefono"], schema => schema.required())
);

exports.validateUpdateAfiliado = validate(baseSchema.min(1));

exports.validateAfiliadoId = validateObjectIdParam;
