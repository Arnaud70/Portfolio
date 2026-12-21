import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { mergeSiteContent } from '@/lib/defaultSiteContent';
import {
  deleteMediaItem,
  fetchMediaLibrary,
  fetchSiteContentConfig,
  isPortfolioApiConfigured,
  resetSiteContentConfig,
  saveSiteContentConfig,
  uploadMediaFile,
  type MediaFolder,
} from '@/lib/projectsApi';
import type { SiteContentConfig } from '@/types';

export const CMS_QUERY_KEYS = {
  siteContent: ['portfolio', 'site-content'] as const,
  mediaLibrary: ['portfolio', 'media-library'] as const,
};

export function useSiteContent() {
  const apiConfigured = isPortfolioApiConfigured();
  const query = useQuery({
    queryKey: CMS_QUERY_KEYS.siteContent,
    queryFn: fetchSiteContentConfig,
    enabled: apiConfigured,
    staleTime: 1000 * 60 * 2,
    retry: 1,
  });

  const content = useMemo(
    () => mergeSiteContent(query.data?.content),
    [query.data?.content],
  );

  return {
    content,
    hasCustomContent: Boolean(query.data?.content),
    updatedAt: query.data?.updatedAt ?? null,
    isLoading: apiConfigured && query.isLoading,
    isError: query.isError,
  };
}

export function useSaveSiteContentMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (content: SiteContentConfig) => saveSiteContentConfig(content),
    onSuccess: (data) => {
      queryClient.setQueryData(CMS_QUERY_KEYS.siteContent, {
        content: data.content,
        updatedAt: data.updatedAt,
      });
      void queryClient.invalidateQueries({ queryKey: CMS_QUERY_KEYS.siteContent });
      void queryClient.invalidateQueries({ queryKey: ['github'] });
    },
  });
}

export function useResetSiteContentMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => resetSiteContentConfig(),
    onSuccess: () => {
      queryClient.setQueryData(CMS_QUERY_KEYS.siteContent, {
        content: null,
        updatedAt: null,
      });
      void queryClient.invalidateQueries({ queryKey: CMS_QUERY_KEYS.siteContent });
    },
  });
}

export function useMediaLibrary(enabled: boolean) {
  return useQuery({
    queryKey: CMS_QUERY_KEYS.mediaLibrary,
    queryFn: fetchMediaLibrary,
    enabled: enabled && isPortfolioApiConfigured(),
    staleTime: 1000 * 60,
    retry: false,
  });
}

export function useUploadMediaMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ file, folder }: { file: File; folder?: MediaFolder }) =>
      uploadMediaFile(file, folder),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: CMS_QUERY_KEYS.mediaLibrary });
    },
  });
}

export function useDeleteMediaMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (key: string) => deleteMediaItem(key),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: CMS_QUERY_KEYS.mediaLibrary });
    },
  });
}
