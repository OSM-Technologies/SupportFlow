import { useQuery, useMutation, useApolloClient } from '@apollo/client/react';
import { gql } from '@apollo/client';

const CATEGORIES_QUERY = gql`query CatalogCategories { catalogCategories { id name description isActive order } }`;
const STATUSES_QUERY = gql`query CatalogStatuses { catalogStatuses { id name description order } }`;
const PRIORITIES_QUERY = gql`query CatalogPriorities { catalogPriorities { id name description color order responseTimeTarget } }`;
const TAGS_QUERY = gql`query CatalogTags { catalogTags { id name color isActive } }`;
const SUBCATEGORIES_QUERY = gql`query Subcategories($categoryId: String) { catalogSubcategories(categoryId: $categoryId) { id name description isActive categoryId } }`;

const CREATE_CATEGORY = gql`mutation CreateCategory($input: CatInput!) { createCategory(input: $input) { id name } }`;
const UPDATE_CATEGORY = gql`mutation UpdateCategory($id: String!, $input: CatInput!) { updateCategory(id: $id, input: $input) { id name } }`;

const CREATE_PRIORITY = gql`mutation CreatePriority($input: CatInput!) { createPriority(input: $input) { id name } }`;
const UPDATE_PRIORITY = gql`mutation UpdatePriority($id: String!, $input: CatInput!) { updatePriority(id: $id, input: $input) { id name } }`;

const CREATE_STATUS = gql`mutation CreateStatus($input: CatInput!) { createStatus(input: $input) { id name } }`;
const UPDATE_STATUS = gql`mutation UpdateStatus($id: String!, $input: CatInput!) { updateStatus(id: $id, input: $input) { id name } }`;

const CREATE_TAG = gql`mutation CreateTag($input: CatInput!) { createTag(input: $input) { id name color } }`;
const UPDATE_TAG = gql`mutation UpdateTag($id: String!, $input: CatInput!) { updateTag(id: $id, input: $input) { id name } }`;

const CREATE_SUBCAT = gql`mutation CreateSubcategory($input: SubcatInput!) { createSubcategory(input: $input) { id name } }`;
const UPDATE_SUBCAT = gql`mutation UpdateSubcategory($id: String!, $input: CatInput!) { updateSubcategory(id: $id, input: $input) { id name } }`;

export function useCategories() { return useQuery(CATEGORIES_QUERY, { fetchPolicy: 'cache-and-network' }); }
export function useStatuses() { return useQuery(STATUSES_QUERY, { fetchPolicy: 'cache-and-network' }); }
export function usePriorities() { return useQuery(PRIORITIES_QUERY, { fetchPolicy: 'cache-and-network' }); }
export function useTags() { return useQuery(TAGS_QUERY, { fetchPolicy: 'cache-and-network' }); }
export function useSubcategories(categoryId?: string) { return useQuery(SUBCATEGORIES_QUERY, { variables: { categoryId }, fetchPolicy: 'cache-and-network', skip: !categoryId }); }

function useCatMutation(createDoc: any, updateDoc: any, refetch: string) {
  const client = useApolloClient();
  return {
    create: useMutation(createDoc, { onCompleted: () => client.refetchQueries({ include: [refetch] }) }),
    update: useMutation(updateDoc, { onCompleted: () => client.refetchQueries({ include: [refetch] }) }),
  };
}

export function useCategoryMutations() { return useCatMutation(CREATE_CATEGORY, UPDATE_CATEGORY, 'CatalogCategories'); }
export function usePriorityMutations() { return useCatMutation(CREATE_PRIORITY, UPDATE_PRIORITY, 'CatalogPriorities'); }
export function useStatusMutations() { return useCatMutation(CREATE_STATUS, UPDATE_STATUS, 'CatalogStatuses'); }
export function useTagMutations() { return useCatMutation(CREATE_TAG, UPDATE_TAG, 'CatalogTags'); }
export function useSubcategoryMutations() { return useCatMutation(CREATE_SUBCAT, UPDATE_SUBCAT, 'catalogSubcategories'); }
