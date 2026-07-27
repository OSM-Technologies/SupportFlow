import { ApolloClient, InMemoryCache, createHttpLink, from, split } from '@apollo/client';
import { setContext } from '@apollo/client/link/context';
import { onError } from '@apollo/client/link/error';
import { Observable } from '@apollo/client/core';
import { GraphQLWsLink } from '@apollo/client/link/subscriptions';
import { createClient } from 'graphql-ws';
import { getMainDefinition } from '@apollo/client/utilities';
import { emitSessionExpired } from '@/lib/auth-events';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const WS_URL = API_URL.replace(/^http/, 'ws');

const httpLink = createHttpLink({
  uri: `${API_URL}/graphql`,
});

const authLink = setContext((_, { headers }) => {
  const token = localStorage.getItem('accessToken');
  return {
    headers: {
      ...headers,
      authorization: token ? `Bearer ${token}` : '',
    },
  };
});

let isRefreshing = false;
let pendingOperations: Array<(token: string) => void> = [];

function resolvePendingOperations(token: string) {
  for (const resolve of pendingOperations) resolve(token);
  pendingOperations = [];
}

function rejectPendingOperations() {
  pendingOperations = [];
}

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = localStorage.getItem('refreshToken');
  if (!refreshToken) return null;

  try {
    const { data } = await axios.post(`${API_URL}/auth/refresh`, { refreshToken });
    localStorage.setItem('accessToken', data.accessToken);
    localStorage.setItem('refreshToken', data.refreshToken);
    return data.accessToken;
  } catch {
    return null;
  }
}

const errorLink = onError((data: any) => {
  const graphQLErrors = data?.graphQLErrors;
  const networkError = data?.networkError;
  const operation = data?.operation;
  const forwardFn = data?.forward;
  const context = operation?.getContext();

  const is401Error =
    graphQLErrors?.some(
      (err: any) => (err.extensions?.code === 401 || err.extensions?.statusCode === 401),
    ) ||
    (networkError && 'statusCode' in networkError && (networkError as unknown as { statusCode: number }).statusCode === 401);

  if (context?._retried || !is401Error || !operation || !forwardFn) return;

  const storedRefreshToken = localStorage.getItem('refreshToken');
  if (!storedRefreshToken) {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    emitSessionExpired();
    return;
  }

  operation.setContext({ _retried: true });

  if (!isRefreshing) {
    isRefreshing = true;

    return new Observable((observer) => {
      refreshAccessToken()
        .then((newToken) => {
          isRefreshing = false;

          if (newToken) {
            resolvePendingOperations(newToken);
            operation.setContext(({ headers = {} }: { headers?: Record<string, string> }) => ({
              headers: { ...headers, authorization: `Bearer ${newToken}` },
            }));
            forwardFn(operation).subscribe(observer);
          } else {
            rejectPendingOperations();
            localStorage.removeItem('accessToken');
            localStorage.removeItem('refreshToken');
            localStorage.removeItem('user');
            emitSessionExpired();
            observer.error(data?.networkError || data?.graphQLErrors?.[0]);
          }
        })
        .catch((error) => {
          isRefreshing = false;
          rejectPendingOperations();
          observer.error(error);
        });
    });
  }

  return new Observable((observer) => {
    pendingOperations.push((token: string) => {
      operation.setContext(({ headers = {} }: { headers?: Record<string, string> }) => ({
        headers: { ...headers, authorization: `Bearer ${token}` },
      }));
      forwardFn(operation).subscribe(observer);
    });
  });
});

const wsLink = new GraphQLWsLink(
  createClient({
    url: `${WS_URL}/graphql`,
    connectionParams: () => {
      const token = localStorage.getItem('accessToken');
      return { Authorization: token ? `Bearer ${token}` : '' };
    },
  }),
);

const splitLink = split(
  ({ query }) => {
    const definition = getMainDefinition(query);
    return definition.kind === 'OperationDefinition' && definition.operation === 'subscription';
  },
  wsLink,
  from([errorLink, authLink, httpLink]),
);

export const apolloClient = new ApolloClient({
  link: splitLink,
  cache: new InMemoryCache(),
  defaultOptions: {
    watchQuery: {
      fetchPolicy: 'cache-and-network',
    },
    query: {
      fetchPolicy: 'network-only',
    },
  },
});
