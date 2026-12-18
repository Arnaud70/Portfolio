import type { GithubRepo } from '@/lib/github';
import type { PortfolioProjectConfig } from '@/lib/projectsApi';
import type { Project, ProjectCategory } from '@/types';
import { featuredGithubProjects, profile } from '@/data/profile';

const MOBILE_HINTS = ['react-native', 'flutter', 'android', 'ios', 'expo'];
const DESKTOP_HINTS = ['electron', 'tauri', 'desktop'];
const DESIGN_HINTS = ['figma', 'design', 'ui-kit', 'branding'];

export function inferCategory(repo: GithubRepo): ProjectCategory {
  const haystack = `${repo.name} ${repo.description ?? ''} ${repo.topics.join(' ')}`.toLowerCase();
  if (MOBILE_HINTS.some((h) => haystack.includes(h))) return 'mobile';
  if (DESKTOP_HINTS.some((h) => haystack.includes(h))) return 'desktop';
  if (DESIGN_HINTS.some((h) => haystack.includes(h))) return 'design';
  return 'web';
}

export function humanizeName(name: string) {
  return name
    .replace(/[-_]/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function mapRepoToProject(repo: GithubRepo, config?: PortfolioProjectConfig): Project {
  const editorial = featuredGithubProjects.find((project) => project.repository === repo.name);

  return {
    id: String(repo.id),
    slug: repo.name,
    title: config?.custom_title ?? editorial?.title ?? humanizeName(repo.name),
    description: config?.custom_description ?? editorial?.description ?? repo.description ?? '—',
    image: config?.image_url || `/images/projects/${repo.name}.jpg`,
    technologies: [repo.language, ...repo.topics].filter((v): v is string => Boolean(v)).slice(0, 6),
    githubUrl: repo.html_url,
    demoUrl: config?.demo_url ?? (repo.homepage || undefined),
    category: config?.category ?? inferCategory(repo),
    status: config?.status ?? (repo.homepage ? 'live' : 'in-progress'),
    stars: repo.stargazers_count,
    updatedAt: repo.pushed_at,
  };
}

export function mapConfigOnlyToProject(config: PortfolioProjectConfig): Project {
  return {
    id: String(config.repo_id ?? config.repo_name),
    slug: config.repo_name,
    title: config.custom_title ?? humanizeName(config.repo_name),
    description: config.custom_description ?? '—',
    image: config.image_url || `/images/projects/${config.repo_name}.jpg`,
    technologies: [],
    githubUrl: `https://github.com/${profile.githubUsername}/${config.repo_name}`,
    demoUrl: config.demo_url ?? undefined,
    category: config.category,
    status: config.status,
    updatedAt: config.updated_at,
  };
}

export function mergePublishedProjects(
  repos: GithubRepo[],
  configs: PortfolioProjectConfig[],
): Project[] {
  const reposByName = new Map(repos.map((repo) => [repo.name, repo]));

  return configs
    .filter((config) => config.visible)
    .sort((a, b) => a.display_order - b.display_order)
    .map((config) => {
      const repo = reposByName.get(config.repo_name);
      return repo ? mapRepoToProject(repo, config) : mapConfigOnlyToProject(config);
    });
}

export function mapGithubReposToProjects(repos: GithubRepo[]): Project[] {
  const reposByName = new Map(repos.map((repo) => [repo.name, repo]));

  return featuredGithubProjects.flatMap((project) => {
    const repo = reposByName.get(project.repository);
    return repo ? [mapRepoToProject(repo)] : [];
  });
}
