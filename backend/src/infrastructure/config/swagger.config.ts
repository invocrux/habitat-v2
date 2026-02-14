import swaggerJsdoc from 'swagger-jsdoc';
const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Habitat V2 Backend API',
      version: '1.0.0',
      description: 'API para el sistema de gestión de mejora de viviendas',
      contact: {
        name: 'Habitat V2',
        email: 'support@habitatv2.com',
      },
    },
    servers: [
      {
        url: 'http://localhost:3000',
        description: 'Servidor de desarrollo',
      },
      {
        url: 'https://api.habitatv2.com',
        description: 'Servidor de producción',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
  },
  apis: ['./src/infrastructure/adapters/routes/*.ts'],
};
export const swaggerSpec = swaggerJsdoc(options);