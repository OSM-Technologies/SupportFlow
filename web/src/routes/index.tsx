import { createRootRoute, createRoute, createRouter, Outlet, redirect } from '@tanstack/react-router';
import { AppLayout } from '@/components/layout/app-layout';
import { LoginPage } from '@/features/auth/pages/login.page';
import { DashboardPage } from '@/features/dashboard/pages/dashboard.page';
import { IncidentsPage } from '@/features/incidents/pages/incidents.page';
import { IncidentDetailPage } from '@/features/incidents/pages/incident-detail.page';
import { UsersPage } from '@/features/users/pages/users.page';
import { ReportsPage } from '@/features/reports/pages/reports.page';

const rootRoute = createRootRoute({
  component: () => <Outlet />,
});

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/login',
  component: LoginPage,
});

const authenticatedLayout = createRoute({
  getParentRoute: () => rootRoute,
  id: 'authenticated',
  beforeLoad: ({ location }) => {
    const accessToken = localStorage.getItem('accessToken');
    if (!accessToken) {
      throw redirect({
        to: '/login',
        search: { redirect: location.href },
      });
    }
  },
  component: () => (
    <AppLayout>
      <Outlet />
    </AppLayout>
  ),
});

const dashboardRoute = createRoute({
  getParentRoute: () => authenticatedLayout,
  path: '/',
  component: DashboardPage,
});

const incidentsRoute = createRoute({
  getParentRoute: () => authenticatedLayout,
  path: '/incidents',
  component: IncidentsPage,
});

const incidentDetailRoute = createRoute({
  getParentRoute: () => authenticatedLayout,
  path: '/incidents/$incidentId',
  component: IncidentDetailPage,
});

const usersRoute = createRoute({
  getParentRoute: () => authenticatedLayout,
  path: '/users',
  beforeLoad: () => {
    const userStr = localStorage.getItem('user');
    const user = userStr ? JSON.parse(userStr) : null;
    if (user?.role !== 'ADMIN') {
      throw redirect({ to: '/' });
    }
  },
  component: UsersPage,
});

const reportsRoute = createRoute({
  getParentRoute: () => authenticatedLayout,
  path: '/reports',
  component: ReportsPage,
});

const routeTree = rootRoute.addChildren([
  loginRoute,
  authenticatedLayout.addChildren([
    dashboardRoute,
    incidentsRoute,
    incidentDetailRoute,
    usersRoute,
    reportsRoute,
  ]),
]);

export const router = createRouter({
  routeTree,
  defaultPreload: 'intent',
});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
