import { useQuery, useMutation, useApolloClient } from '@apollo/client/react';
import { gql } from '@apollo/client';

const USERS_QUERY = gql`query Users($page: Int!, $limit: Int!, $role: UserRole, $search: String) { users(page: $page, limit: $limit, role: $role, search: $search) { items { id email name role roleId isActive createdAt updatedAt avatarStorageKey } total page limit totalPages } }`;
const CREATE_USER = gql`mutation CreateUser($input: CreateUserInput!) { createUser(input: $input) { id email name role roleId isActive createdAt avatarStorageKey } }`;
const UPDATE_USER = gql`mutation UpdateUser($id: String!, $input: UpdateUserInput!) { updateUser(id: $id, input: $input) { id email name role roleId isActive updatedAt avatarStorageKey } }`;
const REMOVE_USER = gql`mutation RemoveUser($id: String!) { removeUser(id: $id) { id } }`;
const CHANGE_PASSWORD = gql`mutation ChangePassword($id: String!, $input: ChangePasswordInput!) { changePassword(id: $id, input: $input) { id } }`;

export function useUsersQuery(page: number, limit: number, role?: string, search?: string) {
  return useQuery(USERS_QUERY, { variables: { page, limit, role: role || null, search: search || null }, fetchPolicy: 'cache-and-network' });
}
export function useCreateUserMutation() {
  const client = useApolloClient();
  return useMutation(CREATE_USER, { onCompleted: () => client.refetchQueries({ include: ['Users'] }) });
}
export function useUpdateUserMutation() {
  const client = useApolloClient();
  return useMutation(UPDATE_USER, { onCompleted: () => client.refetchQueries({ include: ['Users'] }) });
}
export function useRemoveUserMutation() {
  const client = useApolloClient();
  return useMutation(REMOVE_USER, { onCompleted: () => client.refetchQueries({ include: ['Users'] }) });
}
export function useChangePasswordMutation() {
  const client = useApolloClient();
  return useMutation(CHANGE_PASSWORD, { onCompleted: () => client.refetchQueries({ include: ['Users'] }) });
}
