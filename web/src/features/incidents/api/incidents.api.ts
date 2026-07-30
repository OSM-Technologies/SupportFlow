import { gql } from '@apollo/client';
import { useQuery, useMutation, useApolloClient } from '@apollo/client/react';

const INCIDENTS_QUERY = gql` query Incidents($page: Int!, $limit: Int!, $filter: IncidentFilterInput, $sort: IncidentSortInput) { incidents(page: $page, limit: $limit, filter: $filter, sort: $sort) { items { id title description categoryId priorityId statusId createdById assignedToId projectId createdAt updatedAt createdBy { id name email role } assignedTo { id name email role } comments { id content authorId createdAt updatedAt author { id name email avatarStorageKey } } attachments { id originalName mimeType sizeBytes createdAt } } total page limit totalPages } } `;
const INCIDENT_QUERY = gql` query Incident($id: String!) { incident(id: $id) { id title description categoryId priorityId statusId createdById assignedToId projectId createdAt updatedAt createdBy { id name email role } assignedTo { id name email role } comments { id content authorId createdAt updatedAt author { id name email avatarStorageKey } } attachments { id originalName mimeType sizeBytes createdAt storageKey } } } `;
const CREATE_INCIDENT = gql` mutation CreateIncident($input: CreateIncidentInput!) { createIncident(input: $input) { id title description categoryId priorityId statusId createdAt updatedAt } } `;
const UPDATE_INCIDENT = gql` mutation UpdateIncident($id: String!, $input: UpdateIncidentInput!) { updateIncident(id: $id, input: $input) { id title description categoryId priorityId statusId assignedToId updatedAt } } `;
const UPDATE_STATUS = gql` mutation UpdateIncidentStatus($id: String!, $status: String!) { updateIncidentStatus(id: $id, status: $status) { id statusId updatedAt } } `;
const ADD_COMMENT = gql` mutation AddComment($input: CreateCommentInput!) { addComment(input: $input) { id content authorId incidentId createdAt } } `;
const INCIDENT_EVENTS = gql` query IncidentEvents($incidentId: String!) { incidentEvents(incidentId: $incidentId) { id type actorId metadata createdAt } } `;

export function useIncidentsQuery(page: number, limit: number, filter?: Record<string, unknown>, sort?: Record<string, string>, skip?: boolean) {
  const vars: Record<string, unknown> = { page, limit };
  if (filter && Object.keys(filter).length > 0) vars.filter = filter;
  if (sort) vars.sort = sort;
  return useQuery(INCIDENTS_QUERY, { variables: vars, fetchPolicy: 'cache-and-network', skip });
}

export function useIncidentQuery(id: string) {
  return useQuery(INCIDENT_QUERY, { variables: { id }, skip: !id });
}

export function useIncidentEvents(incidentId: string) {
  return useQuery(INCIDENT_EVENTS, { variables: { incidentId }, skip: !incidentId });
}

export function useCreateIncidentMutation() {
  const client = useApolloClient();
  return useMutation(CREATE_INCIDENT, { onCompleted: () => client.refetchQueries({ include: ['Incidents'] }) });
}

export function useUpdateIncidentMutation() {
  const client = useApolloClient();
  return useMutation(UPDATE_INCIDENT, { onCompleted: () => client.refetchQueries({ include: ['Incidents'] }) });
}

export function useUpdateStatusMutation() {
  const client = useApolloClient();
  return useMutation(UPDATE_STATUS, { onCompleted: () => client.refetchQueries({ include: ['Incidents'] }) });
}

export function useAddCommentMutation() {
  const client = useApolloClient();
  return useMutation(ADD_COMMENT, {
    onCompleted: () => {
      client.refetchQueries({ include: ['Incident'] });
      client.refetchQueries({ include: ['Incidents'] });
    },
  });
}
