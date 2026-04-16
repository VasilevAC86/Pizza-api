const productModel = require('../model/Product.js');

module.exports = {
    getAll: async (req, res) => {
        // let productList;
        // productModel.findAll()
        //     .then((data) => {
        //         productList = data;
        //     })

        const productList = await productModel.findAll();
        res.send(JSON.stringify(productList));
    }
}