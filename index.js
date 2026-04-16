const express = require('express');
const path = require('path');
const { specs, swaggerUi } = require('./swagger');
const apiRouter = require(path.resolve(__dirname, 'routes/api.routes.js'));

const app = express();

app.use(express.static(path.resolve(__dirname, 'public')));

app.use('/docs', swaggerUi.serve, swaggerUi.setup(specs, {
    explorer: true,
    customCss: '.swagger-ui .topbar { display: none }',
    customSiteTitle: 'Pizza App API Documentation',
    customfavIcon: '/favicon.ico',
    swaggerOptions: {
        persistAuthorization: true,
        displayRequestDuration: true,
        filter: true,
        tryItOutEnabled: true
    }
}));

app.use('/api/v1/', apiRouter);

app.get("/", (req, res) => {
    res.send('{"service": "pizza-api", "status": "OK"}')
})

app.get("/health", (req, res) => {
    res.send('{"service": "pizza-api", "status": "OK"}')
})

app.listen(3000, () => {
    console.log('server start on port 3000');
})