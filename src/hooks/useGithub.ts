import { useQuery } from '@tanstack/react-query';
import { fetchGithubRepos, fetchGithubStats } from '@/lib/github';
import { useSiteContent } from '@/hooks/useSiteContent';

const ONE_HOUR = 1000 * 60 * 60;

/** Latest, non-fork, non-archived repositories — used to populate the Projects section. */
export function useGithubRepos() {
  const { content } = useSiteContent();
  const username = content.githubSection.username.trim() || 'Arnaud70';

  return useQuery({
    queryKey: ['github', 'repos', username],
    queryFn: () => fetchGithubRepos(username),
    staleTime: ONE_HOUR,
    retry: 1,
  });
}

/** Aggregate profile statistics (repo count, followers, top languages). */
export function useGithubStats() {
  const { content } = useSiteContent();
  const username = content.githubSection.username.trim() || 'Arnaud70';

  return useQuery({
    queryKey: ['github', 'stats', username],
    queryFn: () => fetchGithubStats(username),
    staleTime: ONE_HOUR,
    retry: 1,
  });
}
