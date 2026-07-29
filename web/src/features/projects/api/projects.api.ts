import { useQuery, useMutation, useApolloClient } from '@apollo/client/react';
import { gql } from '@apollo/client';
import { authApolloClient } from '@/lib/auth-apollo';

const PROJECTS_QUERY = gql`
  query Projects {
    projects {
      id
      name
      description
      isActive
      createdAt
      updatedAt
      users {
        userId
        userName
        userEmail
        userRole
      }
    }
  }
`;

const CREATE_PROJECT = gql`
  mutation CreateProject($input: CreateProjectInput!) {
    createProject(input: $input) {
      id
      name
      description
      isActive
      createdAt
      updatedAt
      users {
        userId
        userName
        userEmail
        userRole
      }
    }
  }
`;

const UPDATE_PROJECT = gql`
  mutation UpdateProject($id: String!, $input: UpdateProjectInput!) {
    updateProject(id: $id, input: $input) {
      id
      name
      description
      isActive
      updatedAt
      users {
        userId
        userName
        userEmail
        userRole
      }
    }
  }
`;

const REMOVE_PROJECT = gql`
  mutation RemoveProject($id: String!) {
    removeProject(id: $id) {
      id
      name
    }
  }
`;

const ASSIGN_USER = gql`
  mutation AssignUserToProject($projectId: String!, $userId: String!) {
    assignUserToProject(projectId: $projectId, userId: $userId) {
      id
      users {
        userId
        userName
        userEmail
        userRole
      }
    }
  }
`;

const REMOVE_USER_FROM_PROJECT = gql`
  mutation RemoveUserFromProject($projectId: String!, $userId: String!) {
    removeUserFromProject(projectId: $projectId, userId: $userId) {
      id
      users {
        userId
        userName
        userEmail
        userRole
      }
    }
  }
`;

const USERS_FOR_SELECT = gql`
  query UsersForSelect {
    users(page: 1, limit: 100) {
      items {
        id
        name
        email
        role
      }
    }
  }
`;

export function useProjects() {
  return useQuery(PROJECTS_QUERY, { fetchPolicy: 'cache-and-network' });
}

export function useUsersForSelect() {
  return useQuery(USERS_FOR_SELECT, { fetchPolicy: 'cache-and-network', client: authApolloClient });
}

export function useCreateProjectMutation() {
  const client = useApolloClient();
  return useMutation(CREATE_PROJECT, {
    onCompleted: () => {
      client.refetchQueries({ include: ['Projects'] });
      client.refetchQueries({ include: ['MyProjectsQuery'] });
    },
  });
}

export function useUpdateProjectMutation() {
  const client = useApolloClient();
  return useMutation(UPDATE_PROJECT, {
    onCompleted: () => {
      client.refetchQueries({ include: ['Projects'] });
      client.refetchQueries({ include: ['MyProjectsQuery'] });
    },
  });
}

export function useRemoveProjectMutation() {
  const client = useApolloClient();
  return useMutation(REMOVE_PROJECT, {
    onCompleted: () => {
      client.refetchQueries({ include: ['Projects'] });
      client.refetchQueries({ include: ['MyProjectsQuery'] });
    },
  });
}

export function useAssignUserMutation() {
  const client = useApolloClient();
  return useMutation(ASSIGN_USER, {
    onCompleted: () => {
      client.refetchQueries({ include: ['Projects'] });
      client.refetchQueries({ include: ['MyProjectsQuery'] });
    },
  });
}

export function useRemoveUserFromProjectMutation() {
  const client = useApolloClient();
  return useMutation(REMOVE_USER_FROM_PROJECT, {
    onCompleted: () => {
      client.refetchQueries({ include: ['Projects'] });
      client.refetchQueries({ include: ['MyProjectsQuery'] });
    },
  });
}
