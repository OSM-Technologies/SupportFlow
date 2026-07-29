import { type ReactNode, useState, useMemo, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from '@tanstack/react-router';
import { useAuth } from '@/stores/auth';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { LogOut, Menu, X, Sun, Moon, AlertCircle, Bell, Check, Briefcase } from 'lucide-react';
import { useQuery, useSubscription, useMutation, useApolloClient } from '@apollo/client/react';
import { gql } from '@apollo/client';
import { ROLE_LABELS } from '@/features/shared/constants';
import { useTheme } from '@/lib/theme';
import { useProjectContext } from '@/stores/project';
import { navigationConfig, categoryLabels } from '@/config/navigation';
import { format } from 'date-fns';
import { toast } from 'sonner';
import type { NavItem } from '@/config/navigation';

interface AppLayoutProps {
  children: ReactNode;
}

interface NotifItem {
  id: string;
  type: string;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
}

const UNREAD_COUNT = gql`query UnreadCount { unreadNotificationCount }`;
const MY_NOTIFICATIONS = gql`query MyNotifications { myNotifications { id type title message read createdAt } }`;
const MARK_READ = gql`mutation MarkRead($id: String!) { markNotificationRead(id: $id) }`;
const MARK_ALL_READ = gql`mutation MarkAllRead { markAllNotificationsRead }`;
const NOTIF_SUB = gql`subscription OnNotification { notificationReceived { id type title message read } }`;

export function AppLayout({ children }: AppLayoutProps) {
  const { user, logout } = useAuth();
  const { isDark, toggle: toggleTheme } = useTheme();
  const { selectedProjectId, projects, selectProject } = useProjectContext();
  const location = useLocation();
  const navigate = useNavigate();
  const client = useApolloClient();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const categorizedNav = useMemo(() => {
    const userPermissions = user?.permissions ?? [];
    const filtered = navigationConfig.filter(
      (item) => !item.permission || userPermissions.includes(item.permission)
    );
    const grouped = new Map<string, NavItem[]>();
    for (const item of filtered) {
      const list = grouped.get(item.category) ?? [];
      list.push(item);
      grouped.set(item.category, list);
    }
    return Array.from(grouped.entries()).map(([category, items]) => ({
      category,
      label: categoryLabels[category] ?? category,
      items,
    }));
  }, [user]);

  const handleLogout = async () => {
    await logout();
    navigate({ to: '/login' });
  };

  const initials = user?.name
    ?.split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) ?? 'U';

  const { data: notifData } = useQuery(UNREAD_COUNT, {
    pollInterval: 5000,
    skip: !user,
  });
  const unreadCount = (notifData as { unreadNotificationCount?: number })?.unreadNotificationCount;

  const { data: notifListData } = useQuery(MY_NOTIFICATIONS, {
    skip: !notifOpen,
    fetchPolicy: 'cache-and-network',
  });
  const notifications: NotifItem[] = (notifListData as { myNotifications?: NotifItem[] })?.myNotifications ?? [];

  const [markRead] = useMutation(MARK_READ);
  const [markAllRead] = useMutation(MARK_ALL_READ);

  const prevCount = useRef(unreadCount);

  useSubscription(NOTIF_SUB, {
    skip: !user,
    onData: ({ data }) => {
      const notif = (data.data as { notificationReceived?: NotifItem })?.notificationReceived;
      if (notif) {
        client.refetchQueries({ include: ['UnreadCount', 'MyNotifications'] });
        toast(notif.title, { description: notif.message });
      }
    },
  });

  useEffect(() => {
    if (unreadCount && unreadCount > (prevCount.current ?? 0)) {
      prevCount.current = unreadCount;
    }
  }, [unreadCount]);

  const handleMarkRead = async (id: string) => {
    await markRead({ variables: { id } });
    client.refetchQueries({ include: ['UnreadCount', 'MyNotifications'] });
  };

  const handleMarkAllRead = async () => {
    await markAllRead();
    client.refetchQueries({ include: ['UnreadCount', 'MyNotifications'] });
  };

  return (
    <div className="flex h-screen bg-background">
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 transform border-r bg-card transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center gap-2 border-b px-6">
          <AlertCircle className="size-6 text-primary" />
          <span className="text-lg font-semibold">SupportFlow</span>
        </div>

        <nav className="flex flex-col gap-4 p-4">
          {categorizedNav.map(({ category, label, items }) => (
            <div key={category}>
              <p className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                {label}
              </p>
              <div className="flex flex-col gap-0.5">
                {items.map((item) => {
                  const isActive = location.pathname === item.path;
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                        isActive
                          ? 'bg-primary text-primary-foreground'
                          : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                      }`}
                      onClick={() => setSidebarOpen(false)}
                    >
                      <Icon className="size-4" />
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </aside>

      {sidebarOpen && (
        <button
          type="button"
          className="fixed inset-0 z-40 w-full bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
        />
      )}

      <div className="flex flex-1 flex-col overflow-hidden">
        <header className="flex h-16 items-center gap-4 border-b bg-card px-6">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            {sidebarOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </Button>

          <div className="flex-1" />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-8 gap-1.5 max-w-56">
                <Briefcase className="size-3.5 shrink-0 text-muted-foreground" />
                <span className="truncate text-sm">
                  {selectedProjectId
                    ? (projects.find((p) => p.id === selectedProjectId)?.name ?? 'Proyecto')
                    : (projects[0]?.name ?? 'Sin proyecto')}
                </span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-64">
              <div className="px-2 py-1.5">
                <p className="text-xs font-semibold text-muted-foreground">Proyectos</p>
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                {projects.map((project) => (
                  <DropdownMenuItem
                    key={project.id}
                    className="flex items-center justify-between"
                    onClick={() => selectProject(project.id)}
                  >
                    <span className="truncate text-sm">{project.name}</span>
                    {selectedProjectId === project.id && (
                      <Check className="size-3.5 shrink-0 text-primary" />
                    )}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu open={notifOpen} onOpenChange={(v) => { setNotifOpen(v); if (v) client.refetchQueries({ include: ['MyNotifications'] }); }}>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="size-8 relative" aria-label="Notificaciones">
                <Bell className="size-4" />
                {unreadCount ? (
                  <span className="absolute -top-0.5 -right-0.5 flex size-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                ) : null}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-80">
              <div className="flex items-center justify-between px-4 py-2">
                <p className="text-sm font-semibold">Notificaciones</p>
                {notifications.some(n => !n.read) && (
                  <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={handleMarkAllRead}>
                    <Check className="mr-1 size-3" /> Marcar todas leidas
                  </Button>
                )}
              </div>
              <DropdownMenuSeparator />
              <div className="max-h-80 overflow-y-auto">
                {notifications.length === 0 ? (
                  <p className="px-4 py-8 text-center text-sm text-muted-foreground">No hay notificaciones</p>
                ) : (
                  notifications.map((n) => (
                    <DropdownMenuItem
                      key={n.id}
                      className={`flex cursor-pointer flex-col items-start gap-0.5 px-4 py-3 ${!n.read ? 'bg-blue-50/50 dark:bg-blue-950/20' : ''}`}
                      onClick={() => { if (!n.read) handleMarkRead(n.id); }}
                    >
                      <div className="flex w-full items-start justify-between gap-2">
                        <span className="text-sm font-medium">{n.title}</span>
                        {!n.read && <span className="mt-0.5 size-2 shrink-0 rounded-full bg-blue-500" />}
                      </div>
                      <p className="text-xs text-muted-foreground">{n.message}</p>
                      <p className="text-[10px] text-muted-foreground">{format(new Date(n.createdAt), 'dd/MM HH:mm')}</p>
                    </DropdownMenuItem>
                  ))
                )}
              </div>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            className="size-8"
          >
            {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger className="flex cursor-pointer items-center gap-2 rounded-md p-1 hover:bg-accent focus-visible:outline-none">
              <div className="relative flex size-8 shrink-0 overflow-hidden rounded-full">
                {user?.avatarStorageKey ? (
                  <img
                    src={`${import.meta.env.VITE_AUTH_API_URL ?? 'http://localhost:3001'}/users/${user.id}/avatar`}
                    alt={user.name}
                    className="size-full object-cover"
                  />
                ) : (
                  <div className="flex size-full items-center justify-center bg-muted text-xs text-muted-foreground">
                    {initials}
                  </div>
                )}
              </div>
              <div className="hidden text-left sm:block">
                <p className="text-sm font-medium">{user?.name}</p>
                <p className="text-xs text-muted-foreground">
                  {user ? ROLE_LABELS[user.role] : ''}
                </p>
              </div>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuGroup>
                <DropdownMenuLabel className="font-normal">
                  <div className="flex items-center gap-3">
                    <div className="relative flex size-10 shrink-0 overflow-hidden rounded-full">
                      {user?.avatarStorageKey ? (
                        <img
                          src={`${import.meta.env.VITE_AUTH_API_URL ?? 'http://localhost:3001'}/users/${user.id}/avatar`}
                          alt={user.name}
                          className="size-full object-cover"
                        />
                      ) : (
                        <div className="flex size-full items-center justify-center bg-muted text-sm text-muted-foreground">
                          {initials}
                        </div>
                      )}
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <p className="text-sm font-medium">{user?.name}</p>
                      <p className="text-xs text-muted-foreground">{user?.email}</p>
                    </div>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout}>
                  <LogOut className="mr-2 size-4" />
                  Cerrar sesion
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>

        <main className="flex-1 overflow-auto p-6">{children}</main>
      </div>
    </div>
  );
}
