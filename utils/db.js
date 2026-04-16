const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const DB_PATH = path.join(__dirname, '../database/pizza_app.db');

let db = null;

function getDatabase() {
    if(!db) {
        db = new sqlite3.Database(DB_PATH, (err) => {
            if(err) {
                console.error('Database connection error: '. err.message);
                throw err;
            }
            console.log("Database connection successfuly");
        })
    }
    return db;
}

module.exports = getDatabase();