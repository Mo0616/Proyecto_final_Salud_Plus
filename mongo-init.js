db.createUser({
  user: "root",
  pwd: "rootpass",
  roles: [
    { role: "readWrite", db: "epsdb" },
    { role: "readWrite", db: "admin" }
  ]
});

db.createCollection("usuarios");

db.usuarios.insertOne({
  nombre: "Administrador",
  email: "admin@saludplus.com",
  password: "$2b$10$w1kHr7Crx8rtp36rc8z4nugj4qLtBpljsZOXAhRFOqzWkIfKjFr2S", 
  tipo: "medico"
});
db.usuarios.insertOne({
  nombre: "Paciente Demo",
  email: "paciente@saludplus.com",
  password: "$2b$10$w1kHr7Crx8rtp36rc8z4nugj4qLtBpljsZOXAhRFOqzWkIfKjFr2S",
  tipo: "paciente"
});
// password = admin123
db.createCollection("afiliados");
db.afiliados.insertMany([
  { nombre: "Carlos Pérez", documento: "100200300", telefono: "3001234567", creadoEl: new Date() },
  { nombre: "Laura Gómez", documento: "900800700", telefono: "3107654321", creadoEl: new Date() }
]);

db.createCollection("citas");
db.citas.insertMany([
  {
    email: "paciente@saludplus.com",
    medico: "admin@saludplus.com",
    fecha: "2025-11-24",
    hora: "10:00",
    estado: "pendiente",
    creadaEl: new Date()
  }
]);

db.createCollection("historiales");
db.historiales.insertMany([
  {
    pacienteEmail: "paciente@saludplus.com",
    titulo: "Consulta general",
    descripcion: "Paciente reporta dolor de cabeza y fatiga.",
    diagnostico: "Estrés",
    tratamiento: "Descanso y analgésicos suaves",
    fecha: "2025-11-10",
    medicoEmail: "admin@saludplus.com",
    medicoNombre: "Administrador",
    creadoEl: new Date()
  }
]);

print("\n========== Snapshot EPSDB ==========\n");

print("Usuarios:");
db.usuarios.find({}, { password: 0 }).pretty().forEach(doc => printjson(doc));

print("\nAfiliados:");
db.afiliados.find().pretty().forEach(doc => printjson(doc));

print("\nCitas:");
db.citas.find().pretty().forEach(doc => printjson(doc));

print("\nHistoriales:");
db.historiales.find().pretty().forEach(doc => printjson(doc));

print("\n========== Fin del snapshot ==========\n");
