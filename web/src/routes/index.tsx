import { createRootRoute, createRoute, createRouter, Outlet, redirect } from '@tanstack/react-router';
import { AppLayout } from '@/components/layout/app-layout';
import { LoginPage } from '@/features/auth/pages/login.page';
import { DashboardPage } from '@/features/dashboard/pages/dashboard.page';
import { IncidentsPage } from '@/features/incidents/pages/incidents.page';
import { IncidentDetailPage } from '@/features/incidents/pages/incident-detail.page';
import { UsersPage } from '@/features/users/pages/users.page';
import { ReportsPage } from '@/features/reports/pages/reports.page';
import { RolesPage } from '@/features/roles/pages/roles.page';
import { CatalogsPage } from '@/features/catalogs/pages/catalogs.page';
import { SettingsPage } from '@/features/settings/pages/settings.page';
import { ProjectsPage } from '@/features/projects/pages/projects.page';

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
  id: 'app',
  beforeLoad: () => {
    const accessToken = localStorage.getItem('accessToken');
    if (!accessToken) {
      throw redirect({
        to: '/login',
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
    if (!user?.permissions?.includes('users:read')) {
      throw redirect({ to: '/' });
    }
  },
  component: UsersPage,
});

const reportsRoute = createRoute({
  getParentRoute: () => authenticatedLayout,
  path: '/reports',
  beforeLoad: () => {
    const userStr = localStorage.getItem('user');
    const user = userStr ? JSON.parse(userStr) : null;
    if (!user?.permissions?.includes('reports:read')) {
      throw redirect({ to: '/' });
    }
  },
  component: ReportsPage,
});

const rolesRoute = createRoute({
  getParentRoute: () => authenticatedLayout,
  path: '/roles',
  beforeLoad: () => {
    const userStr = localStorage.getItem('user');
    const user = userStr ? JSON.parse(userStr) : null;
    if (!user?.permissions?.includes('roles:read')) {
      throw redirect({ to: '/' });
    }
  },
  component: RolesPage,
});

const catalogsRoute = createRoute({
  getParentRoute: () => authenticatedLayout,
  path: '/catalogs',
  beforeLoad: () => {
    const userStr = localStorage.getItem('user');
    const user = userStr ? JSON.parse(userStr) : null;
    if (!user?.permissions?.includes('catalogs:read')) {
      throw redirect({ to: '/' });
    }
  },
  component: CatalogsPage,
});

const projectsRoute = createRoute({
  getParentRoute: () => authenticatedLayout,
  path: '/projects',
  beforeLoad: () => {
    const userStr = localStorage.getItem('user');
    const user = userStr ? JSON.parse(userStr) : null;
    if (!user?.permissions?.includes('projects:read')) {
      throw redirect({ to: '/' });
    }
  },
  component: ProjectsPage,
});

const settingsRoute = createRoute({
  getParentRoute: () => authenticatedLayout,
  path: '/settings',
  beforeLoad: () => {
    const userStr = localStorage.getItem('user');
    const user = userStr ? JSON.parse(userStr) : null;
    if (!user?.permissions?.includes('settings:read')) {
      throw redirect({ to: '/' });
    }
  },
  component: SettingsPage,
});

const routeTree = rootRoute.addChildren([
  loginRoute,
  authenticatedLayout.addChildren([
    dashboardRoute,
    incidentsRoute,
    incidentDetailRoute,
    usersRoute,
    reportsRoute,
    rolesRoute,
    catalogsRoute,
    projectsRoute,
    settingsRoute,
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
