import { GraphQLFormattedError } from 'graphql';
import { unwrapResolverError } from '@apollo/server/errors';
import { HttpException } from '@nestjs/common';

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
