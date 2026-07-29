import { useQuery } from '@apollo/client/react';
import { gql } from '@apollo/client';
import { authApolloClient } from '@/lib/auth-apollo';

const TECHNICIANS_QUERY = gql`query { technicians { id name email } }`;
const USERS_LIST_QUERY = gql`query UsersList($page: Int!, $limit: Int!) { users(page: $page, limit: $limit) { items { id name email role } } }`;

export function useTechniciansList() {
  return useQuery(TECHNICIANS_QUERY, { fetchPolicy: 'cache-and-network', pollInterval: 600000, client: authApolloClient });
}
export function useUsersList(enabled = true) {
  return useQuery(USERS_LIST_QUERY, { variables: { page: 1, limit: 100 }, skip: !enabled, fetchPolicy: 'cache-and-network', client: authApolloClient });
}
