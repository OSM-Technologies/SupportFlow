import { useQuery } from '@tanstack/react-query';
import { gqlRequest } from '@/lib/graphql';
import type { User } from '@/features/shared/types';

const TECHNICIANS_QUERY = `
  query Technicians {
    technicians { id name email }
  }
`;

const USERS_LIST_QUERY = `
  query UsersList($page: Int!, $limit: Int!) {
    users(page: $page, limit: $limit) {
      items { id name email role }
    }
  }
`;

export function useTechniciansList() {
  return useQuery({
    queryKey: ['technicians', 'list'],
    queryFn: () => gqlRequest<{ technicians: User[] }>(TECHNICIANS_QUERY),
    select: (data) => data.technicians,
    staleTime: 1000 * 60 * 10,
  });
}

export function useUsersList(enabled = true) {
  return useQuery({
    queryKey: ['users', 'list'],
    queryFn: () =>
      gqlRequest<{ users: { items: User[] } }>(USERS_LIST_QUERY, {
        page: 1,
        limit: 100,
      }),
    select: (data) => data.users.items,
    staleTime: 1000 * 60 * 5,
    enabled,
  });
}
