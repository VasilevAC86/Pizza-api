const db = require('../utils/db');

module.exports = {

    findAll() {
        return new Promise((resolve, reject) => {
            let query = "SELECT * FROM products";

            const params = [];

            db.all(query, params, (err, rows) => {
                if(err) { reject(err) }
                resolve(rows)
            })
        })
    }
}