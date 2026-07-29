import { useQuery } from '@apollo/client/react';
import { gql } from '@apollo/client';
import { authApolloClient } from '@/lib/auth-apollo';

const USERS_QUERY = gql`query Users($page: Int!, $limit: Int!, $role: UserRole, $search: String) { users(page: $page, limit: $limit, role: $role, search: $search) { items { id email name role roleId isActive createdAt updatedAt avatarStorageKey } total page limit totalPages } }`;
const CREATE_USER = gql`mutation CreateUser($input: CreateUserInput!) { createUser(input: $input) { id email name role roleId isActive createdAt avatarStorageKey } }`;
const UPDATE_USER = gql`mutation UpdateUser($id: String!, $input: UpdateUserInput!) { updateUser(id: $id, input: $input) { id email name role roleId isActive updatedAt avatarStorageKey } }`;
const REMOVE_USER = gql`mutation RemoveUser($id: String!) { removeUser(id: $id) { id } }`;
const CHANGE_PASSWORD = gql`mutation ChangePassword($id: String!, $input: ChangePasswordInput!) { changePassword(id: $id, input: $input) { id } }`;

export function useUsersQuery(page: number, limit: number, role?: string, search?: string) {
  return useQuery(USERS_QUERY, { variables: { page, limit, role: role || null, search: search || null }, fetchPolicy: 'cache-and-network', client: authApolloClient });
}

export function useCreateUserMutation() {
  return [
    async (opts: { variables: { input: Record<string, unknown> } }) => {
      const result = await authApolloClient.mutate({ mutation: CREATE_USER, variables: opts.variables, refetchQueries: [{ query: USERS_QUERY, variables: { page: 1, limit: 10 } }] });
      return result;
    },
    { loading: false },
  ] as const;
}

export function useUpdateUserMutation() {
  return [
    async (opts: { variables: { id: string; input: Record<string, unknown> } }) => {
      const result = await authApolloClient.mutate({ mutation: UPDATE_USER, variables: opts.variables, refetchQueries: [{ query: USERS_QUERY, variables: { page: 1, limit: 10 } }] });
      return result;
    },
    { loading: false },
  ] as const;
}

export function useRemoveUserMutation() {
  return [
    async (opts: { variables: { id: string } }) => {
      const result = await authApolloClient.mutate({ mutation: REMOVE_USER, variables: opts.variables, refetchQueries: [{ query: USERS_QUERY, variables: { page: 1, limit: 10 } }] });
      return result;
    },
    { loading: false },
  ] as const;
}

export function useChangePasswordMutation() {
  return [
    async (opts: { variables: { id: string; input: { newPassword: string } } }) => {
      const result = await authApolloClient.mutate({ mutation: CHANGE_PASSWORD, variables: opts.variables });
      return result;
    },
    { loading: false },
  ] as const;
}
