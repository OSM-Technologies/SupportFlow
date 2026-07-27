import { useEffect } from 'react';
import { RouterProvider } from '@tanstack/react-router';
import { ApolloProvider } from '@apollo/client/react';
import { Toaster } from 'sonner';
import { apolloClient } from '@/lib/apollo';
import { AuthProvider } from '@/stores/auth';
import { ProjectProvider } from '@/stores/project';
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
        <AuthProvider>
          <ProjectProvider>
            <RouterProvider router={router} />
            <Toaster richColors position="top-right" />
          </ProjectProvider>
        </AuthProvider>
    </ApolloProvider>
  );
}
