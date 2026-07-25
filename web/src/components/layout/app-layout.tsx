import { type ReactNode } from 'react';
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
import { LogOut, Menu, X, Sun, Moon, AlertCircle, Bell } from 'lucide-react';
import { useState, useMemo } from 'react';
import { useQuery } from '@apollo/client/react';
import { gql } from '@apollo/client';
import { ROLE_LABELS } from '@/features/shared/constants';
import { useTheme } from '@/lib/theme';
import { navigationConfig, categoryLabels } from '@/config/navigation';
import type { NavItem } from '@/config/navigation';

interface AppLayoutProps {
  children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const { user, logout } = useAuth();
  const { isDark, toggle: toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const categorizedNav = useMemo(() => {
    const filtered = navigationConfig.filter(() => true);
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
  }, []);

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

  const { data: notifData } = useQuery(gql`query UnreadCount { unreadNotificationCount }`, {
    pollInterval: 5000,
    skip: !user,
  });
  const unreadCount = (notifData as { unreadNotificationCount?: number })?.unreadNotificationCount;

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

          <Button variant="ghost" size="icon" className="size-8 relative">
            <Bell className="size-4" />
            {unreadCount ? (
              <span className="absolute -top-0.5 -right-0.5 flex size-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">{unreadCount > 9 ? '9+' : unreadCount}</span>
            ) : null}
          </Button>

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
                    src={`${import.meta.env.VITE_API_URL ?? 'http://localhost:3000'}/users/${user.id}/avatar`}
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
                          src={`${import.meta.env.VITE_API_URL ?? 'http://localhost:3000'}/users/${user.id}/avatar`}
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
