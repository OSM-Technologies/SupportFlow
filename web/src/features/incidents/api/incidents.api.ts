import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { gqlRequest } from '@/lib/graphql';
import type { Incident, Comment } from '@/features/shared/types';

const INCIDENTS_QUERY = `
  query Incidents($page: Int!, $limit: Int!, $filter: IncidentFilterInput, $sort: IncidentSortInput) {
    incidents(page: $page, limit: $limit, filter: $filter, sort: $sort) {
      items {
        id title description category priority status
        createdById assignedToId createdAt updatedAt
        createdBy { id name email role }
        assignedTo { id name email role }
        comments { id content authorId createdAt updatedAt }
      }
      total page limit totalPages
    }
  }
`;

const INCIDENT_QUERY = `
  query Incident($id: String!) {
    incident(id: $id) {
      id title description category priority status
      createdById assignedToId createdAt updatedAt
      createdBy { id name email role }
      assignedTo { id name email role }
      comments { id content authorId createdAt updatedAt }
    }
  }
`;

const CREATE_INCIDENT = `
  mutation CreateIncident($input: CreateIncidentInput!) {
    createIncident(input: $input) {
      id title description category priority status createdAt updatedAt
    }
  }
`;

const UPDATE_INCIDENT = `
  mutation UpdateIncident($id: String!, $input: UpdateIncidentInput!) {
    updateIncident(id: $id, input: $input) {
      id title description category priority status assignedToId updatedAt
    }
  }
`;

const UPDATE_STATUS = `
  mutation UpdateIncidentStatus($id: String!, $status: IncidentStatus!) {
    updateIncidentStatus(id: $id, status: $status) {
      id status updatedAt
    }
  }
`;

const ADD_COMMENT = `
  mutation AddComment($input: CreateCommentInput!) {
    addComment(input: $input) {
      id content authorId incidentId createdAt
    }
  }
`;

export function useIncidents(
  page: number,
  limit: number,
  filter?: Record<string, unknown>,
  sort?: Record<string, string>,
) {
  return useQuery({
    queryKey: ['incidents', { page, limit, filter, sort }],
    queryFn: () =>
      gqlRequest<{ incidents: { items: Incident[]; total: number; page: number; limit: number; totalPages: number } }>(
        INCIDENTS_QUERY,
        { page, limit, filter, sort },
      ),
    select: (data) => data.incidents,
  });
}

export function useIncident(id: string) {
  return useQuery({
    queryKey: ['incident', id],
    queryFn: () =>
      gqlRequest<{ incident: Incident }>(INCIDENT_QUERY, { id }),
    select: (data) => data.incident,
    enabled: !!id,
  });
}

export function useCreateIncident() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { title: string; description: string; category: string; priority?: string }) =>
      gqlRequest<{ createIncident: Incident }>(CREATE_INCIDENT, { input }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['incidents'] });
      queryClient.refetchQueries({ queryKey: ['incidents'] });
    },
  });
}

export function useUpdateIncident() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Record<string, unknown> }) =>
      gqlRequest<{ updateIncident: Incident }>(UPDATE_INCIDENT, { id, input }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['incidents'] });
    },
  });
}

export function useUpdateIncidentStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      gqlRequest<{ updateIncidentStatus: Incident }>(UPDATE_STATUS, { id, status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['incidents'] });
      queryClient.invalidateQueries({ queryKey: ['incident'] });
    },
  });
}

export function useAddComment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { content: string; incidentId: string }) =>
      gqlRequest<{ addComment: Comment }>(ADD_COMMENT, { input }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['incident'] });
    },
  });
}
