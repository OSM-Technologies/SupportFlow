import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { gqlRequest } from '@/lib/graphql';
import type { User } from '@/features/shared/types';

const USERS_QUERY = `
  query Users($page: Int!, $limit: Int!, $role: UserRole, $search: String) {
    users(page: $page, limit: $limit, role: $role, search: $search) {
      items { id email name role isActive createdAt updatedAt }
      total page limit totalPages
    }
  }
`;

const CREATE_USER = `
  mutation CreateUser($input: CreateUserInput!) {
    createUser(input: $input) { id email name role isActive createdAt }
  }
`;

const UPDATE_USER = `
  mutation UpdateUser($id: String!, $input: UpdateUserInput!) {
    updateUser(id: $id, input: $input) { id email name role isActive updatedAt }
  }
`;

const REMOVE_USER = `
  mutation RemoveUser($id: String!) {
    removeUser(id: $id) { id }
  }
`;

const CHANGE_PASSWORD = `
  mutation ChangePassword($id: String!, $input: ChangePasswordInput!) {
    changePassword(id: $id, input: $input) { id }
  }
`;

export function useUsers(page: number, limit: number, role?: string, search?: string) {
  return useQuery({
    queryKey: ['users', { page, limit, role, search }],
    queryFn: () =>
      gqlRequest<{ users: { items: User[]; total: number; page: number; limit: number; totalPages: number } }>(
        USERS_QUERY,
        { page, limit, role: role || null, search: search || null },
      ),
    select: (data) => data.users,
  });
}

export function useCreateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { email: string; password: string; name: string; role?: string }) =>
      gqlRequest<{ createUser: User }>(CREATE_USER, { input }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
}

export function useUpdateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Record<string, unknown> }) =>
      gqlRequest<{ updateUser: User }>(UPDATE_USER, { id, input }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
}

export function useRemoveUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      gqlRequest<{ removeUser: User }>(REMOVE_USER, { id }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
}

export function useChangePassword() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, newPassword }: { id: string; newPassword: string }) =>
      gqlRequest<{ changePassword: User }>(CHANGE_PASSWORD, {
        id,
        input: { newPassword },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
    },
  });
}
