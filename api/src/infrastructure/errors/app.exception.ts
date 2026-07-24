import { HttpException, HttpStatus } from '@nestjs/common';
import type { AppErrorPayload, ErrorCode } from './error-codes';

export class AppException extends HttpException {
  readonly errorCode: ErrorCode;

  constructor(payload: AppErrorPayload) {
    super(
      {
        code: payload.code,
        message: payload.message,
        ...(payload.details && { details: payload.details }),
      },
      payload.statusCode,
    );
    this.errorCode = payload.code;
  }

  static notFound(code: ErrorCode, message: string): AppException {
    return new AppException({ code, message, statusCode: HttpStatus.NOT_FOUND });
  }

  static forbidden(code: ErrorCode, message: string): AppException {
    return new AppException({ code, message, statusCode: HttpStatus.FORBIDDEN });
  }

  static badRequest(code: ErrorCode, message: string, details?: Record<string, unknown>): AppException {
    return new AppException({ code, message, statusCode: HttpStatus.BAD_REQUEST, details });
  }

  static conflict(code: ErrorCode, message: string): AppException {
    return new AppException({ code, message, statusCode: HttpStatus.CONFLICT });
  }

  static unauthorized(code: ErrorCode, message: string): AppException {
    return new AppException({ code, message, statusCode: HttpStatus.UNAUTHORIZED });
  }
}
