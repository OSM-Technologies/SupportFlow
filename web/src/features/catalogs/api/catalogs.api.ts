import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { gqlRequest } from '@/lib/graphql';

interface CatalogItem {
  id: string; name: string; description?: string | null;
  isActive?: boolean; order?: number; color?: string | null;
  responseTimeTarget?: number | null;
}

const CATEGORIES_QUERY = `query { catalogCategories { id name description isActive order } }`;
const STATUSES_QUERY = `query { catalogStatuses { id name description order } }`;
const PRIORITIES_QUERY = `query { catalogPriorities { id name description order responseTimeTarget } }`;
const TAGS_QUERY = `query { catalogTags { id name color isActive } }`;
const UPDATE_CATEGORY = `mutation UpdateCategory($id: String!, $input: MutationInput!) { updateCategory(id: $id, input: $input) { id name } }`;
const CREATE_TAG = `mutation CreateTag($input: MutationInput!) { createTag(input: $input) { id name color } }`;

export function useCategories() {
  return useQuery({ queryKey: ['catalog', 'categories'], queryFn: () => gqlRequest<{ catalogCategories: CatalogItem[] }>(CATEGORIES_QUERY), select: (d) => d.catalogCategories });
}
export function useStatuses() {
  return useQuery({ queryKey: ['catalog', 'statuses'], queryFn: () => gqlRequest<{ catalogStatuses: CatalogItem[] }>(STATUSES_QUERY), select: (d) => d.catalogStatuses });
}
export function usePriorities() {
  return useQuery({ queryKey: ['catalog', 'priorities'], queryFn: () => gqlRequest<{ catalogPriorities: CatalogItem[] }>(PRIORITIES_QUERY), select: (d) => d.catalogPriorities });
}
export function useTags() {
  return useQuery({ queryKey: ['catalog', 'tags'], queryFn: () => gqlRequest<{ catalogTags: CatalogItem[] }>(TAGS_QUERY), select: (d) => d.catalogTags });
}
export function useUpdateCategory() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: ({ id, input }: { id: string; input: Record<string, unknown> }) => gqlRequest(UPDATE_CATEGORY, { id, input }), onSuccess: () => qc.invalidateQueries({ queryKey: ['catalog'] }) });
}
export function useCreateTag() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: (input: Record<string, unknown>) => gqlRequest(CREATE_TAG, { input }), onSuccess: () => qc.invalidateQueries({ queryKey: ['catalog'] }) });
}
