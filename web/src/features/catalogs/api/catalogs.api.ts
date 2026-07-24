import { useQuery, useMutation, useApolloClient } from '@apollo/client/react';
import { gql } from '@apollo/client';

const CATEGORIES_QUERY = gql`query { catalogCategories { id name description isActive order } }`;
const STATUSES_QUERY = gql`query { catalogStatuses { id name description order } }`;
const PRIORITIES_QUERY = gql`query { catalogPriorities { id name description order responseTimeTarget } }`;
const TAGS_QUERY = gql`query { catalogTags { id name color isActive } }`;
const CREATE_CATEGORY = gql`mutation CreateCategory($input: CatInput!) { createCategory(input: $input) { id name } }`;
const UPDATE_CATEGORY = gql`mutation UpdateCategory($id: String!, $input: CatInput!) { updateCategory(id: $id, input: $input) { id name } }`;
const CREATE_TAG = gql`mutation CreateTag($input: CatInput!) { createTag(input: $input) { id name color } }`;
const UPDATE_TAG = gql`mutation UpdateTag($id: String!, $input: CatInput!) { updateTag(id: $id, input: $input) { id name } }`;

export function useCategories() {
  return useQuery(CATEGORIES_QUERY, { fetchPolicy: 'cache-and-network' });
}
export function useStatuses() {
  return useQuery(STATUSES_QUERY, { fetchPolicy: 'cache-and-network' });
}
export function usePriorities() {
  return useQuery(PRIORITIES_QUERY, { fetchPolicy: 'cache-and-network' });
}
export function useTags() {
  return useQuery(TAGS_QUERY, { fetchPolicy: 'cache-and-network' });
}
export function useCreateCategory() {
  const client = useApolloClient();
  return useMutation(CREATE_CATEGORY, { onCompleted: () => client.refetchQueries({ include: ['catalogCategories'] }) });
}
export function useUpdateCategory() {
  const client = useApolloClient();
  return useMutation(UPDATE_CATEGORY, { onCompleted: () => client.refetchQueries({ include: ['catalogCategories'] }) });
}
export function useCreateTag() {
  const client = useApolloClient();
  return useMutation(CREATE_TAG, { onCompleted: () => client.refetchQueries({ include: ['catalogTags'] }) });
}
export function useUpdateTag() {
  const client = useApolloClient();
  return useMutation(UPDATE_TAG, { onCompleted: () => client.refetchQueries({ include: ['catalogTags'] }) });
}
