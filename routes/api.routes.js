const express = require('express');
const productRouter = require('./product.routes.js');
const controller = require('../controllers/api.controller.js');

const router = express.Router();

router.use((req, res, next) => {
    res.appendHeader("Content-Type", "application/json");
    next();
});

router.get('/', controller.index);

router.use('/product/', productRouter);

module.exports = router;