import dotenv from 'dotenv';
import { App } from "./app.js";

// Cargar variables de entorno
dotenv.config();

async function main() {
    try {
        const app = new App();
        const puerto = process.env.PORT || 3000;

        await app.iniciar(Number(puerto))
    } catch (error) {
        console.error('Error al iniciar la aplicación:', error);
        process.exit(1)
    }
}

main()