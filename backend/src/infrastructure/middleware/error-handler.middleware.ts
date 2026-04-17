import { Request, Response, NextFunction } from 'express';
import { ValidationException } from '../../shared/exceptions/validation.exception.js';
import { UsuarioNoEncontradoException } from '../../shared/exceptions/usuario-no-encontrado.exception.js';

type HttpLikeError = Error & {
  status?: number;
  statusCode?: number;
  type?: string;
  limit?: number;
};

export class ErrorHandlerMiddleware {
  ejecutar = (err: Error, req: Request, res: Response, next: NextFunction): void => {
    console.error('Error:', err.message);

    const httpError = err as HttpLikeError;
    if (
      httpError.type === 'entity.too.large' ||
      httpError.status === 413 ||
      httpError.statusCode === 413
    ) {
      const contentLengthHeader = req.headers['content-length'];
      const contentLengthBytes =
        typeof contentLengthHeader === 'string'
          ? Number(contentLengthHeader)
          : Array.isArray(contentLengthHeader)
            ? Number(contentLengthHeader[0])
            : NaN;

      const tamanoRecibidoMb =
        Number.isFinite(contentLengthBytes) && contentLengthBytes > 0
          ? (contentLengthBytes / (1024 * 1024)).toFixed(2)
          : null;

      const limiteMb =
        typeof httpError.limit === 'number'
          ? (httpError.limit / (1024 * 1024)).toFixed(2)
          : null;

      const objetivo = req.originalUrl.includes('/proyectos/importar')
        ? 'El archivo de importación'
        : 'El archivo enviado';

      const detalles = [
        tamanoRecibidoMb ? `Tamaño recibido: ${tamanoRecibidoMb} MB.` : null,
        limiteMb ? `Límite permitido: ${limiteMb} MB.` : null,
      ]
        .filter((detalle): detalle is string => detalle !== null)
        .join(' ');

      res.status(413).json({
        error: `${objetivo} es demasiado grande para procesarlo.${detalles ? ` ${detalles}` : ''} Reducí el tamaño del archivo o aumentá REQUEST_BODY_LIMIT en el backend.`,
      });
      return;
    }

    if (err instanceof ValidationException) {
      res.status(400).json({ error: err.message });
      return;
    }
    if (err instanceof UsuarioNoEncontradoException) {
      res.status(404).json({ error: err.message });
      return;
    }
    // Error genérico (no esperado)
    res.status(500).json({ error: 'Error interno del servidor' });
  };
}
