import { useEffect } from 'react';
import { RouterProvider } from '@tanstack/react-router';
import { QueryClientProvider } from '@tanstack/react-query';
import { ApolloProvider } from '@apollo/client/react';
import { Toaster } from 'sonner';
import { queryClient } from '@/lib/query-client';
import { apolloClient } from '@/lib/apollo';
import { AuthProvider } from '@/stores/auth';
import { router } from '@/routes';
import { onSessionExpired } from '@/lib/auth-events';

export default function App() {
  useEffect(() => {
    return onSessionExpired(() => {
      router.navigate({ to: '/login' });
    });
  }, []);

  return (
    <ApolloProvider client={apolloClient}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <RouterProvider router={router} />
          <Toaster richColors position="top-right" />
        </AuthProvider>
      </QueryClientProvider>
    </ApolloProvider>
  );
}
