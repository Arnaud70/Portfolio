import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchGithubRepos } from '@/lib/github';
import {
  deleteProjectConfig,
  fetchAdminProjectConfigs,
  fetchPublishedProjectConfigs,
  isPortfolioApiConfigured,
  reorderProjectConfigs,
  upsertProjectConfig,
  type PortfolioProjectConfig,
  type UpsertProjectPayload,
} from '@/lib/projectsApi';
import { mapGithubReposToProjects, mergePublishedProjects } from '@/lib/mapRepoToProject';
import { fallbackProjects } from '@/data/profile';
import { useGithubRepos } from '@/hooks/useGithub';
import { useSiteContent } from '@/hooks/useSiteContent';

const ONE_HOUR = 1000 * 60 * 60;

export const PROJECT_QUERY_KEYS = {
  publishedConfigs: ['portfolio', 'published-configs'] as const,
  adminConfigs: ['portfolio', 'admin-configs'] as const,
  dashboardRepos: (username: string) => ['github', 'dashboard-repos', username] as const,
};

/** Public projects: merges visible Neon Postgres configurations with live GitHub metadata. */
export function usePublishedProjects() {
  const apiConfigured = isPortfolioApiConfigured();
  const githubQuery = useGithubRepos();
  const configsQuery = useQuery({
    queryKey: PROJECT_QUERY_KEYS.publishedConfigs,
    queryFn: fetchPublishedProjectConfigs,
    enabled: apiConfigured,
    staleTime: 1000 * 60 * 5,
    retry: 1,
  });

  const projects = useMemo(() => {
    if (apiConfigured && configsQuery.data) {
      return mergePublishedProjects(githubQuery.data ?? [], configsQuery.data);
    }
    if (githubQuery.data?.length) {
      return mapGithubReposToProjects(githubQuery.data);
    }
    if (!apiConfigured || configsQuery.isError) {
      return fallbackProjects;
    }
    return [];
  }, [apiConfigured, configsQuery.data, configsQuery.isError, githubQuery.data]);

  const isLoading = (apiConfigured && configsQuery.isLoading) || (!configsQuery.data && githubQuery.isLoading);
  const isError = apiConfigured ? configsQuery.isError && githubQuery.isError : githubQuery.isError;

  return {
    projects,
    isLoading,
    isError,
    isUsingFallback: (!apiConfigured || configsQuery.isError) && !githubQuery.data?.length,
  };
}

/** Fetches all owner GitHub repositories (including forks/archived) for curation in the dashboard. */
export function useDashboardGithubRepos() {
  const { content } = useSiteContent();
  const username = content.githubSection.username.trim() || 'Arnaud70';

  return useQuery({
    queryKey: PROJECT_QUERY_KEYS.dashboardRepos(username),
    queryFn: () => fetchGithubRepos(username, { includeForks: true, includeArchived: true }),
    staleTime: ONE_HOUR,
    retry: 1,
  });
}

/** Fetches all stored project configurations (visible + hidden) for the authenticated admin. */
export function useAdminProjectConfigs(enabled: boolean) {
  return useQuery({
    queryKey: PROJECT_QUERY_KEYS.adminConfigs,
    queryFn: fetchAdminProjectConfigs,
    enabled: enabled && isPortfolioApiConfigured(),
    retry: false,
  });
}

export function useUpsertProjectMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ repoName, payload }: { repoName: string; payload: UpsertProjectPayload }) =>
      upsertProjectConfig(repoName, payload),
    onSuccess: (updated) => {
      queryClient.setQueryData<{ projects: PortfolioProjectConfig[]; adminEmail: string } | undefined>(
        PROJECT_QUERY_KEYS.adminConfigs,
        (prev) => {
          if (!prev) return prev;
          const exists = prev.projects.some((p) => p.repo_name === updated.repo_name);
          const nextProjects = exists
            ? prev.projects.map((p) => (p.repo_name === updated.repo_name ? updated : p))
            : [...prev.projects, updated];
          nextProjects.sort((a, b) => a.display_order - b.display_order);
          return { ...prev, projects: nextProjects };
        },
      );
      void queryClient.invalidateQueries({ queryKey: PROJECT_QUERY_KEYS.publishedConfigs });
    },
  });
}

export function useReorderProjectsMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (items: Array<{ repo_name: string; display_order: number }>) =>
      reorderProjectConfigs(items),
    onSuccess: (projects) => {
      queryClient.setQueryData<{ projects: PortfolioProjectConfig[]; adminEmail: string } | undefined>(
        PROJECT_QUERY_KEYS.adminConfigs,
        (prev) => (prev ? { ...prev, projects } : prev),
      );
      void queryClient.invalidateQueries({ queryKey: PROJECT_QUERY_KEYS.publishedConfigs });
    },
  });
}

export function useResetProjectMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (repoName: string) => deleteProjectConfig(repoName),
    onSuccess: (_data, repoName) => {
      queryClient.setQueryData<{ projects: PortfolioProjectConfig[]; adminEmail: string } | undefined>(
        PROJECT_QUERY_KEYS.adminConfigs,
        (prev) =>
          prev
            ? { ...prev, projects: prev.projects.filter((p) => p.repo_name !== repoName) }
            : prev,
      );
      void queryClient.invalidateQueries({ queryKey: PROJECT_QUERY_KEYS.publishedConfigs });
    },
  });
}
