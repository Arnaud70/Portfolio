import { getAuthToken } from '@/lib/auth';
import type { ProjectCategory, ProjectStatus } from '@/types';

export interface PortfolioProjectConfig {
  repo_name: string;
  repo_id: number | null;
  visible: boolean;
  display_order: number;
  custom_title: string | null;
  custom_description: string | null;
  category: ProjectCategory;
  status: ProjectStatus;
  demo_url: string | null;
  image_url: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface UpsertProjectPayload {
  repo_id?: number | null;
  visible: boolean;
  display_order: number;
  custom_title?: string | null;
  custom_description?: string | null;
  category: ProjectCategory;
  status: ProjectStatus;
  demo_url?: string | null;
  image_url?: string | null;
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function getApiBaseUrl(): string {
  const url = import.meta.env.VITE_API_URL?.trim();
  if (!url) {
    throw new Error('VITE_API_URL is not configured');
  }
  return url.replace(/\/+$/, '');
}

export function isPortfolioApiConfigured(): boolean {
  return Boolean(import.meta.env.VITE_API_URL?.trim());
}

async function apiFetch<T>(path: string, init: RequestInit = {}, requireAuth = false): Promise<T> {
  const baseUrl = getApiBaseUrl();
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (requireAuth) {
    const token = await getAuthToken();
    if (!token) {
      throw new ApiError(401, 'Authentication session missing or expired');
    }
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers,
  });

  if (!res.ok) {
    let message = `API error ${res.status}`;
    try {
      const data = (await res.json()) as { error?: string };
      if (data?.error) message = data.error;
    } catch {
      // ignore non-JSON error body
    }
    throw new ApiError(res.status, message);
  }

  return res.json() as Promise<T>;
}

export async function fetchPublishedProjectConfigs(): Promise<PortfolioProjectConfig[]> {
  const data = await apiFetch<{ projects: PortfolioProjectConfig[] }>('/projects');
  return data.projects;
}

export async function fetchAdminProjectConfigs(): Promise<{
  projects: PortfolioProjectConfig[];
  adminEmail: string;
}> {
  return apiFetch<{ projects: PortfolioProjectConfig[]; adminEmail: string }>(
    '/admin/projects',
    {},
    true,
  );
}

export async function upsertProjectConfig(
  repoName: string,
  payload: UpsertProjectPayload,
): Promise<PortfolioProjectConfig> {
  const data = await apiFetch<{ project: PortfolioProjectConfig }>(
    `/admin/projects/${encodeURIComponent(repoName)}`,
    {
      method: 'PUT',
      body: JSON.stringify(payload),
    },
    true,
  );
  return data.project;
}

export async function reorderProjectConfigs(
  items: Array<{ repo_name: string; display_order: number }>,
): Promise<PortfolioProjectConfig[]> {
  const data = await apiFetch<{ projects: PortfolioProjectConfig[] }>(
    '/admin/projects/reorder',
    {
      method: 'POST',
      body: JSON.stringify({ items }),
    },
    true,
  );
  return data.projects;
}

export async function deleteProjectConfig(repoName: string): Promise<void> {
  await apiFetch<{ deleted: string }>(
    `/admin/projects/${encodeURIComponent(repoName)}`,
    { method: 'DELETE' },
    true,
  );
}
