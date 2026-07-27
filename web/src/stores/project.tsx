import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react';
import { useQuery } from '@apollo/client/react';
import { gql } from '@apollo/client';

export interface ProjectInfo {
  id: string;
  name: string;
  description?: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface ProjectContextType {
  selectedProjectId: string | null;
  projects: ProjectInfo[];
  loading: boolean;
  selectProject: (projectId: string | null) => void;
  refreshProjects: () => void;
}

const ProjectContext = createContext<ProjectContextType | null>(null);

const MY_PROJECTS = gql`
  query MyProjectsQuery {
    myProjects {
      id
      name
      description
      isActive
      createdAt
      updatedAt
    }
  }
`;

const STORAGE_KEY = 'selectedProjectId';

export function ProjectProvider({ children }: { children: ReactNode }) {
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(() => {
    return localStorage.getItem(STORAGE_KEY) || null;
  });

  const { data, loading, refetch } = useQuery(MY_PROJECTS, {
    fetchPolicy: 'cache-and-network',
  });

  const projects: ProjectInfo[] = (data as { myProjects?: ProjectInfo[] })?.myProjects ?? [];

  const selectProject = useCallback((projectId: string | null) => {
    setSelectedProjectId(projectId);
    if (projectId) {
      localStorage.setItem(STORAGE_KEY, projectId);
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  useEffect(() => {
    if (!loading && projects.length > 0 && !selectedProjectId) {
      selectProject(projects[0].id);
    }
  }, [loading, projects, selectedProjectId, selectProject]);

  return (
    <ProjectContext.Provider
      value={{
        selectedProjectId,
        projects,
        loading,
        selectProject,
        refreshProjects: () => refetch(),
      }}
    >
      {children}
    </ProjectContext.Provider>
  );
}

export function useProjectContext() {
  const ctx = useContext(ProjectContext);
  if (!ctx) {
    throw new Error('useProjectContext must be used within ProjectProvider');
  }
  return ctx;
}
