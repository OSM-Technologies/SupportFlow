import { GraphQLFormattedError } from 'graphql';
import { unwrapResolverError } from '@apollo/server/errors';
import { HttpException } from '@nestjs/common';
import { AppException } from '../../errors/app.exception';

interface OriginalError {
  message: string;
  statusCode: number;
  extensions?: Record<string, unknown>;
}

export function formatGqlError(
  formattedError: GraphQLFormattedError,
  error: unknown,
): GraphQLFormattedError {
  const originalError = unwrapResolverError(error) as OriginalError;

  if (originalError instanceof AppException) {
    const response = originalError.getResponse() as Record<string, unknown>;
    return {
      message: (response.message as string) ?? originalError.message,
      extensions: {
        code: response.code ?? 'INTERNAL_SERVER_ERROR',
        statusCode: originalError.getStatus(),
        ...(response.details ? { details: response.details } : {}),
      },
    };
  }

  if (originalError instanceof HttpException) {
    const response = originalError.getResponse();
    return {
      message: typeof response === 'string' ? response : (response as Record<string, string>).message,
      extensions: {
        code: originalError.getStatus(),
        ...(typeof response === 'object' ? (response as Record<string, unknown>) : {}),
      },
    };
  }

  return {
    message: formattedError.message,
    extensions: {
      code: (originalError as OriginalError)?.statusCode || 'INTERNAL_SERVER_ERROR',
      ...(originalError?.extensions || {}),
    },
  };
}
