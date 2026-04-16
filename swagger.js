const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');

const options = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'Pizza App API',
            version: '1.0.0',
            description: 'API для приложения заказа пиццы',
            contact: {
                name: 'Support Team',
                email: 'support@pizzaapp.com'
            },
            license: {
                name: 'MIT',
                url: 'https://opensource.org/licenses/MIT'
            }
        },
        servers: [
            {
                url: 'http://localhost:3000/api',
                description: 'Локальный сервер'
            },
            {
                url: 'https://api.pizzaapp.com/api',
                description: 'Продакшн сервер'
            }
        ],
        components: {
            schemas: {
                Error: {
                    type: 'object',
                    properties: {
                        error: {
                            type: 'string',
                            description: 'Сообщение об ошибке'
                        }
                    }
                },
                Product: {
                    type: 'object',
                    properties: {
                        id: {
                            type: 'integer',
                            description: 'ID продукта'
                        },
                        name: {
                            type: 'string',
                            description: 'Название пиццы'
                        },
                        price: {
                            type: 'number',
                            format: 'float',
                            description: 'Цена в рублях'
                        },
                        description: {
                            type: 'string',
                            description: 'Описание'
                        },
                        category: {
                            type: 'string',
                            enum: ['classic', 'spicy', 'vegetarian', 'sweet'],
                            description: 'Категория'
                        },
                        is_available: {
                            type: 'boolean',
                            description: 'Доступен ли товар'
                        },
                        composition: {
                            type: 'string',
                            description: 'Состав'
                        }
                    }
                }
            },
            responses: {
                NotFound: {
                    description: 'Ресурс не найден',
                    content: {
                        'application/json': {
                            schema: {
                                $ref: '#/components/schemas/Error'
                            }
                        }
                    }
                },
                Unauthorized: {
                    description: 'Не авторизован',
                    content: {
                        'application/json': {
                            schema: {
                                $ref: '#/components/schemas/Error'
                            }
                        }
                    }
                }
            }
        }
    },
    apis: [
        './routes/*.js',
        './controllers/*.js',
        './models/*.js',
        './swagger/*.js'
    ]
}

const specs = swaggerJsdoc(options);

module.exports = {
    specs,
    swaggerUi
};