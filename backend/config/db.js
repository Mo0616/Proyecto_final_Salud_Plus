const { MongoClient } = require("mongodb");

let db;

async function connectDB() {
    if (db) return db;

    const url = process.env.MONGO_URL;
    const client = new MongoClient(url);

    await client.connect();
    db = client.db("epsdb");

    console.log("📌 MongoDB conectado correctamente");
    return db;
}

module.exports = connectDB;
