import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import {
  FaArrowDown,
  FaArrowUp,
  FaBars,
  FaCheck,
  FaChartPie,
  FaCodeBranch,
  FaCog,
  FaDatabase,
  FaEdit,
  FaEye,
  FaEyeSlash,
  FaFolderOpen,
  FaGlobe,
  FaLayerGroup,
  FaLock,
  FaRedo,
  FaSearch,
  FaSignOutAlt,
  FaSync,
  FaTimes,
  FaTrash,
  FaUserShield,
} from 'react-icons/fa';
import { SEO } from '@/components/common/SEO';
import { LanguageSwitcher } from '@/components/layout/LanguageSwitcher';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { profile } from '@/data/profile';
import { authClient, isNeonAuthConfigured } from '@/lib/auth';
import { type GithubRepo } from '@/lib/github';
import { humanizeName, inferCategory } from '@/lib/mapRepoToProject';
import {
  ApiError,
  isPortfolioApiConfigured,
  type PortfolioProjectConfig,
  type UpsertProjectPayload,
} from '@/lib/projectsApi';
import {
  PROJECT_QUERY_KEYS,
  useAdminProjectConfigs,
  useDashboardGithubRepos,
  useReorderProjectsMutation,
  useResetProjectMutation,
  useUpsertProjectMutation,
} from '@/hooks/useProjects';
import { getIcon } from '@/lib/icons';
import { cn } from '@/lib/utils';
import type { ProjectCategory, ProjectStatus } from '@/types';

type NonNullAuthClient = NonNullable<typeof authClient>;
type DashboardFilter = 'all' | 'visible' | 'hidden' | 'archivedOrFork';
type SidebarTab = 'overview' | 'repos' | 'published' | 'settings';

interface MergedRepoRow {
  repoName: string;
  repo?: GithubRepo;
  config?: PortfolioProjectConfig;
  visible: boolean;
  displayOrder: number;
  title: string;
  description: string;
  category: ProjectCategory;
  status: ProjectStatus;
  demoUrl: string;
  imageUrl: string;
}

const CATEGORIES: ProjectCategory[] = ['web', 'mobile', 'desktop', 'design'];
const STATUSES: ProjectStatus[] = ['live', 'in-progress', 'archived', 'concept'];

const STATUS_BADGE_VARIANT: Record<ProjectStatus, 'success' | 'warning' | 'outline' | 'secondary'> = {
  live: 'success',
  'in-progress': 'warning',
  archived: 'outline',
  concept: 'secondary',
};

function toNumericRepoId(row: MergedRepoRow): number | null {
  if (typeof row.repo?.id === 'number') return row.repo.id;
  if (row.config?.repo_id != null) {
    const parsed = Number(row.config.repo_id);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function AuthScreen({ client }: { client: NonNullAuthClient }) {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const { error } = await client.signIn.email({
        email: email.trim(),
        password,
      });
      if (error) {
        setErrorMsg(error.message || t('dashboard.auth.invalidCredentials'));
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t('dashboard.auth.genericError'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-background text-text">
      <header className="flex items-center justify-between border-b border-border px-6 py-4">
        <Link to="/" className="font-display text-lg font-bold tracking-tight text-text">
          <span className="text-gradient">ARNAUD</span> A.
        </Link>
        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <ThemeToggle />
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-6 py-12">
        <Card className="w-full max-w-md border-border/80">
          <CardHeader className="text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-primary">
              <FaLock className="h-5 w-5" aria-hidden="true" />
            </div>
            <CardTitle className="text-2xl">{t('dashboard.auth.title')}</CardTitle>
            <CardDescription>{t('dashboard.auth.subtitle')}</CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="auth-email" className="mb-1.5 block text-xs font-medium text-text-muted">
                  {t('dashboard.auth.emailLabel')}
                </label>
                <Input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="arnaudakoenoafedikou@gmail.com"
                  autoComplete="email"
                />
              </div>

              <div>
                <label htmlFor="auth-password" className="mb-1.5 block text-xs font-medium text-text-muted">
                  {t('dashboard.auth.passwordLabel')}
                </label>
                <div className="relative">
                  <Input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    autoComplete="current-password"
                    className="pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword ? t('dashboard.auth.hidePassword') : t('dashboard.auth.showPassword')
                    }
                    className="absolute top-1/2 right-3 -translate-y-1/2 rounded-lg p-1.5 text-text-muted transition-colors hover:text-text"
                  >
                    {showPassword ? <FaEyeSlash className="h-4 w-4" /> : <FaEye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-400"
                >
                  {errorMsg}
                </div>
              )}

              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? t('dashboard.auth.submitting') : t('dashboard.auth.signInButton')}
              </Button>
            </form>

            <div className="mt-6 text-center">
              <Link to="/" className="text-xs font-medium text-text-muted hover:text-primary">
                ← {t('dashboard.backToSite')}
              </Link>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

function RepoEditorForm({
  row,
  onSave,
  onReset,
  onCancel,
  isSaving,
}: {
  row: MergedRepoRow;
  onSave: (payload: UpsertProjectPayload) => Promise<void>;
  onReset: () => Promise<void>;
  onCancel: () => void;
  isSaving: boolean;
}) {
  const { t } = useTranslation();
  const [visible, setVisible] = useState(row.visible);
  const [title, setTitle] = useState(row.config?.custom_title ?? row.title);
  const [description, setDescription] = useState(
    row.config?.custom_description ?? row.repo?.description ?? '',
  );
  const [category, setCategory] = useState<ProjectCategory>(row.category);
  const [status, setStatus] = useState<ProjectStatus>(row.status);
  const [demoUrl, setDemoUrl] = useState(row.demoUrl);
  const [imageUrl, setImageUrl] = useState(row.config?.image_url ?? '');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    await onSave({
      repo_id: toNumericRepoId(row),
      visible,
      display_order: row.displayOrder,
      custom_title: title.trim() || null,
      custom_description: description.trim() || null,
      category,
      status,
      demo_url: demoUrl.trim() || null,
      image_url: imageUrl.trim() || null,
    });
    onCancel();
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 space-y-4 border-t border-border pt-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-text-muted">
            {t('dashboard.editor.titleLabel')}
          </label>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={humanizeName(row.repoName)}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-text-muted">
            {t('dashboard.editor.demoUrlLabel')}
          </label>
          <Input
            type="url"
            value={demoUrl}
            onChange={(e) => setDemoUrl(e.target.value)}
            placeholder="https://mon-projet.vercel.app"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-text-muted">
            {t('dashboard.editor.categoryLabel')}
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as ProjectCategory)}
            className="flex h-11 w-full rounded-xl border border-border bg-surface px-4 text-sm text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {t(`projects.filters.${cat}`)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-text-muted">
            {t('dashboard.editor.statusLabel')}
          </label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as ProjectStatus)}
            className="flex h-11 w-full rounded-xl border border-border bg-surface px-4 text-sm text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {STATUSES.map((st) => (
              <option key={st} value={st}>
                {t(`projects.status.${st}`)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium text-text-muted">
          {t('dashboard.editor.imageUrlLabel')}
        </label>
        <Input
          value={imageUrl}
          onChange={(e) => setImageUrl(e.target.value)}
          placeholder={`/images/projects/${row.repoName}.jpg`}
        />
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium text-text-muted">
          {t('dashboard.editor.descriptionLabel')}
        </label>
        <Textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="min-h-24"
          placeholder={t('dashboard.editor.descriptionPlaceholder')}
        />
      </div>

      <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-text">
        <input
          type="checkbox"
          checked={visible}
          onChange={(e) => setVisible(e.target.checked)}
          className="h-4 w-4 rounded border-border accent-primary"
        />
        {t('dashboard.editor.visibleCheckbox')}
      </label>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" size="sm" disabled={isSaving}>
            <FaCheck className="h-3.5 w-3.5" aria-hidden="true" />
            {isSaving ? t('dashboard.editor.saving') : t('dashboard.editor.save')}
          </Button>
          <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
            {t('dashboard.editor.cancel')}
          </Button>
        </div>

        {row.config && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={async () => {
              await onReset();
              onCancel();
            }}
            disabled={isSaving}
            className="text-red-400 hover:border-red-500/40 hover:bg-red-500/10"
          >
            <FaTrash className="h-3 w-3" aria-hidden="true" />
            {t('dashboard.editor.reset')}
          </Button>
        )}
      </div>
    </form>
  );
}

function DashboardWorkspace({
  client,
  userEmail,
}: {
  client: NonNullAuthClient;
  userEmail: string;
}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const GithubIcon = getIcon('github');
  const ExternalIcon = getIcon('externalLink');
  const StarIcon = getIcon('star');

  const githubQuery = useDashboardGithubRepos();
  const adminQuery = useAdminProjectConfigs(true);
  const upsertMutation = useUpsertProjectMutation();
  const reorderMutation = useReorderProjectsMutation();
  const resetMutation = useResetProjectMutation();

  const [activeTab, setActiveTab] = useState<SidebarTab>('repos');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<DashboardFilter>('all');
  const [languageFilter, setLanguageFilter] = useState<string>('all');
  const [editingRepo, setEditingRepo] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const rows = useMemo<MergedRepoRow[]>(() => {
    const githubRepos = githubQuery.data ?? [];
    const configs = adminQuery.data?.projects ?? [];
    const configByName = new Map(configs.map((c) => [c.repo_name, c]));
    const githubByName = new Map(githubRepos.map((r) => [r.name, r]));

    const allNames = new Set<string>([
      ...configs.map((c) => c.repo_name),
      ...githubRepos.map((r) => r.name),
    ]);

    const merged: MergedRepoRow[] = [];
    Array.from(allNames).forEach((repoName, idx) => {
      const repo = githubByName.get(repoName);
      const config = configByName.get(repoName);
      const visible = config?.visible ?? false;
      const displayOrder = config?.display_order ?? 1000 + idx;

      merged.push({
        repoName,
        repo,
        config,
        visible,
        displayOrder,
        title: config?.custom_title ?? (repo ? humanizeName(repo.name) : humanizeName(repoName)),
        description: config?.custom_description ?? repo?.description ?? '—',
        category: config?.category ?? (repo ? inferCategory(repo) : 'web'),
        status: config?.status ?? (repo?.homepage ? 'live' : 'in-progress'),
        demoUrl: config?.demo_url ?? repo?.homepage ?? '',
        imageUrl: config?.image_url ?? `/images/projects/${repoName}.jpg`,
      });
    });

    return merged.sort((a, b) => {
      if (a.visible !== b.visible) return a.visible ? -1 : 1;
      if (a.visible && b.visible && a.displayOrder !== b.displayOrder) {
        return a.displayOrder - b.displayOrder;
      }
      const dateA = a.repo?.pushed_at ?? a.config?.updated_at ?? '';
      const dateB = b.repo?.pushed_at ?? b.config?.updated_at ?? '';
      return dateB.localeCompare(dateA);
    });
  }, [githubQuery.data, adminQuery.data?.projects]);

  const visibleRows = useMemo(() => rows.filter((r) => r.visible), [rows]);

  const availableLanguages = useMemo(() => {
    const counts = new Map<string, number>();
    rows.forEach((row) => {
      const lang = row.repo?.language;
      if (lang) counts.set(lang, (counts.get(lang) ?? 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [rows]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (filter === 'visible' && !row.visible) return false;
      if (filter === 'hidden' && row.visible) return false;
      if (filter === 'archivedOrFork' && !row.repo?.fork && !row.repo?.archived) return false;
      if (languageFilter !== 'all' && row.repo?.language !== languageFilter) return false;

      if (!q) return true;
      const haystack = [
        row.repoName,
        row.title,
        row.description,
        row.repo?.language ?? '',
        ...(row.repo?.topics ?? []),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [rows, filter, languageFilter, search]);

  const stats = useMemo(() => {
    const total = rows.length;
    const published = visibleRows.length;
    const hidden = total - published;
    const langs = availableLanguages.length;
    return { total, published, hidden, langs };
  }, [rows.length, visibleRows.length, availableLanguages.length]);

  async function handleToggleVisibility(row: MergedRepoRow) {
    setFeedback(null);
    const nextVisible = !row.visible;
    const nextOrder = nextVisible
      ? row.config?.display_order ?? visibleRows.length
      : row.displayOrder;

    try {
      await upsertMutation.mutateAsync({
        repoName: row.repoName,
        payload: {
          repo_id: toNumericRepoId(row),
          visible: nextVisible,
          display_order: nextOrder,
          custom_title: row.config?.custom_title ?? null,
          custom_description: row.config?.custom_description ?? null,
          category: row.category,
          status: row.status,
          demo_url: row.config?.demo_url ?? null,
          image_url: row.config?.image_url ?? null,
        },
      });
      setFeedback({
        type: 'success',
        text: nextVisible
          ? t('dashboard.messages.shownOnSite', { name: row.repoName })
          : t('dashboard.messages.hiddenFromSite', { name: row.repoName }),
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : t('dashboard.messages.saveError'),
      });
    }
  }

  async function handleMoveVisible(repoName: string, direction: -1 | 1) {
    const currentIndex = visibleRows.findIndex((r) => r.repoName === repoName);
    const targetIndex = currentIndex + direction;
    if (currentIndex === -1 || targetIndex < 0 || targetIndex >= visibleRows.length) return;

    const reordered = [...visibleRows];
    const [moved] = reordered.splice(currentIndex, 1);
    reordered.splice(targetIndex, 0, moved);

    try {
      await reorderMutation.mutateAsync(
        reordered.map((item, idx) => ({ repo_name: item.repoName, display_order: idx })),
      );
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : t('dashboard.messages.saveError'),
      });
    }
  }

  async function handleSaveEdit(repoName: string, payload: UpsertProjectPayload) {
    setFeedback(null);
    try {
      await upsertMutation.mutateAsync({ repoName, payload });
      setFeedback({
        type: 'success',
        text: t('dashboard.messages.updated', { name: repoName }),
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : t('dashboard.messages.saveError'),
      });
      throw err;
    }
  }

  async function handleReset(repoName: string) {
    setFeedback(null);
    try {
      await resetMutation.mutateAsync(repoName);
      setFeedback({
        type: 'success',
        text: t('dashboard.messages.reset', { name: repoName }),
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : t('dashboard.messages.saveError'),
      });
    }
  }

  function refreshAll() {
    void queryClient.invalidateQueries({ queryKey: PROJECT_QUERY_KEYS.dashboardRepos });
    void queryClient.invalidateQueries({ queryKey: PROJECT_QUERY_KEYS.adminConfigs });
  }

  if (adminQuery.error instanceof ApiError && adminQuery.error.status === 403) {
    return (
      <section className="section-container flex min-h-dvh items-center justify-center py-16">
        <Card className="w-full max-w-lg text-center">
          <CardHeader>
            <CardTitle className="text-red-400">{t('dashboard.forbiddenTitle')}</CardTitle>
            <CardDescription>{t('dashboard.forbiddenText', { email: userEmail })}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap justify-center gap-3">
            <Button variant="secondary" onClick={() => client.signOut()}>
              <FaSignOutAlt className="h-4 w-4" aria-hidden="true" />
              {t('dashboard.signOut')}
            </Button>
            <Link to="/" className={buttonVariants({ variant: 'outline' })}>
              {t('dashboard.backToSite')}
            </Link>
          </CardContent>
        </Card>
      </section>
    );
  }

  const navItems: Array<{
    id: SidebarTab;
    label: string;
    icon: typeof FaChartPie;
    badge?: number;
  }> = [
    { id: 'overview', label: t('dashboard.nav.overview'), icon: FaChartPie },
    { id: 'repos', label: t('dashboard.nav.repos'), icon: FaFolderOpen, badge: stats.total },
    { id: 'published', label: t('dashboard.nav.published'), icon: FaLayerGroup, badge: stats.published },
    { id: 'settings', label: t('dashboard.nav.settings'), icon: FaCog },
  ];

  const activeNavLabel = navItems.find((item) => item.id === activeTab)?.label ?? t('dashboard.title');

  const renderRepoCard = (row: MergedRepoRow, showReorderControls = true) => {
    const isEditing = editingRepo === row.repoName;
    const visibleIndex = row.visible
      ? visibleRows.findIndex((r) => r.repoName === row.repoName)
      : -1;

    return (
      <Card
        key={row.repoName}
        className={cn(
          'p-5 transition-colors',
          row.visible ? 'border-emerald-500/35 bg-surface' : 'border-border bg-surface/70',
        )}
      >
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-base font-semibold text-text sm:text-lg">
                {row.title}
              </h3>

              <Badge variant={row.visible ? 'success' : 'outline'}>
                {row.visible ? (
                  <span className="inline-flex items-center gap-1">
                    <FaEye className="h-3 w-3" aria-hidden="true" />
                    {t('dashboard.statusVisible')}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1">
                    <FaEyeSlash className="h-3 w-3" aria-hidden="true" />
                    {t('dashboard.statusHidden')}
                  </span>
                )}
              </Badge>

              <Badge variant={STATUS_BADGE_VARIANT[row.status]}>
                {t(`projects.status.${row.status}`)}
              </Badge>

              <Badge variant="secondary">{t(`projects.filters.${row.category}`)}</Badge>

              {row.repo?.language && <Badge variant="outline">{row.repo.language}</Badge>}

              {row.repo?.fork && (
                <Badge variant="warning">
                  <FaCodeBranch className="mr-1 h-2.5 w-2.5" aria-hidden="true" />
                  Fork
                </Badge>
              )}

              {row.repo?.archived && <Badge variant="outline">Archivé</Badge>}
            </div>

            <p className="line-clamp-2 text-sm text-text-muted">{row.description}</p>

            <div className="flex flex-wrap items-center gap-4 text-xs text-text-muted">
              <span className="font-mono">{row.repoName}</span>
              {typeof row.repo?.stargazers_count === 'number' && (
                <span className="inline-flex items-center gap-1">
                  <StarIcon className="h-3 w-3" aria-hidden="true" />
                  {row.repo.stargazers_count}
                </span>
              )}
              {row.demoUrl && (
                <a
                  href={row.demoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-primary hover:underline"
                >
                  <ExternalIcon className="h-3 w-3" aria-hidden="true" />
                  Demo
                </a>
              )}
              {row.repo?.html_url && (
                <a
                  href={row.repo.html_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-primary"
                >
                  <GithubIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  GitHub
                </a>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {showReorderControls && row.visible && visibleRows.length > 1 && (
              <div className="flex items-center gap-1 rounded-xl border border-border bg-background p-1">
                <button
                  type="button"
                  onClick={() => handleMoveVisible(row.repoName, -1)}
                  disabled={visibleIndex <= 0 || reorderMutation.isPending}
                  title={t('dashboard.moveUp')}
                  aria-label={t('dashboard.moveUp')}
                  className="rounded-lg p-1.5 text-text-muted transition-colors hover:bg-surface-2 hover:text-text disabled:opacity-30"
                >
                  <FaArrowUp className="h-3 w-3" />
                </button>
                <span className="px-1.5 text-xs font-semibold text-text-muted">
                  #{visibleIndex + 1}
                </span>
                <button
                  type="button"
                  onClick={() => handleMoveVisible(row.repoName, 1)}
                  disabled={
                    visibleIndex === visibleRows.length - 1 || reorderMutation.isPending
                  }
                  title={t('dashboard.moveDown')}
                  aria-label={t('dashboard.moveDown')}
                  className="rounded-lg p-1.5 text-text-muted transition-colors hover:bg-surface-2 hover:text-text disabled:opacity-30"
                >
                  <FaArrowDown className="h-3 w-3" />
                </button>
              </div>
            )}

            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => setEditingRepo(isEditing ? null : row.repoName)}
            >
              <FaEdit className="h-3.5 w-3.5" aria-hidden="true" />
              {t('dashboard.edit')}
            </Button>

            <button
              type="button"
              role="switch"
              aria-checked={row.visible}
              aria-label={
                row.visible
                  ? t('dashboard.hideRepo', { name: row.repoName })
                  : t('dashboard.showRepo', { name: row.repoName })
              }
              disabled={upsertMutation.isPending}
              onClick={() => handleToggleVisibility(row)}
              className={cn(
                'relative inline-flex h-9 items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold transition-all',
                row.visible
                  ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25'
                  : 'border-border bg-background text-text-muted hover:border-primary/40 hover:text-text',
              )}
            >
              <span
                className={cn(
                  'h-2.5 w-2.5 rounded-full transition-colors',
                  row.visible ? 'bg-emerald-400' : 'bg-text-muted/50',
                )}
              />
              {row.visible ? t('dashboard.togglePublic') : t('dashboard.toggleHidden')}
            </button>
          </div>
        </div>

        {isEditing && (
          <RepoEditorForm
            row={row}
            onSave={(payload) => handleSaveEdit(row.repoName, payload)}
            onReset={() => handleReset(row.repoName)}
            onCancel={() => setEditingRepo(null)}
            isSaving={upsertMutation.isPending || resetMutation.isPending}
          />
        )}
      </Card>
    );
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex items-center justify-between border-b border-border px-5 py-5">
          <div>
            <Link to="/" className="font-display text-lg font-bold tracking-tight text-text">
              <span className="text-gradient">ARNAUD</span> A.
            </Link>
            <div className="mt-1 flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              <span className="text-[11px] font-medium uppercase tracking-wider text-text-muted">
                {t('dashboard.badge')}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Fermer le menu"
            className="rounded-lg p-1.5 text-text-muted hover:bg-surface-2 hover:text-text lg:hidden"
          >
            <FaTimes className="h-4 w-4" />
          </button>
        </div>

        <nav className="space-y-1.5 p-4" aria-label="Navigation dashboard">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
                className={cn(
                  'flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all',
                  active
                    ? 'bg-primary text-white shadow-glow'
                    : 'text-text-muted hover:bg-surface-2 hover:text-text',
                )}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </span>
                {typeof item.badge === 'number' && (
                  <span
                    className={cn(
                      'rounded-full px-2 py-0.5 text-xs font-semibold',
                      active ? 'bg-white/20 text-white' : 'bg-surface-2 text-text-muted',
                    )}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-border p-4">
        <div className="flex items-center justify-between px-1">
          <LanguageSwitcher />
          <ThemeToggle />
        </div>

        <Link
          to="/"
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-background px-3 py-2 text-xs font-medium text-text transition-colors hover:border-primary/40 hover:text-primary"
        >
          <FaGlobe className="h-3.5 w-3.5" aria-hidden="true" />
          {t('dashboard.previewPublic')}
        </Link>

        <div className="rounded-xl border border-border bg-background p-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
              <FaUserShield className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-text">{profile.firstName}</p>
              <p className="truncate text-[11px] text-text-muted">{userEmail}</p>
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => client.signOut()}
            className="mt-2.5 w-full justify-start text-red-400 hover:bg-red-500/10 hover:text-red-300"
          >
            <FaSignOutAlt className="h-3.5 w-3.5" aria-hidden="true" />
            {t('dashboard.signOut')}
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-dvh bg-background text-text">
      {/* Desktop Sidebar */}
      <aside className="hidden w-68 shrink-0 border-r border-border bg-surface lg:sticky lg:top-0 lg:block lg:h-dvh">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-72 border-r border-border bg-surface shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-border bg-surface/85 px-4 py-3.5 backdrop-blur-md sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Ouvrir le menu"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-background text-text lg:hidden"
            >
              <FaBars className="h-4 w-4" />
            </button>
            <div>
              <h1 className="font-display text-lg font-bold text-text sm:text-xl">
                {activeNavLabel}
              </h1>
              <p className="hidden text-xs text-text-muted sm:block">{t('dashboard.subtitle')}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={refreshAll}
              disabled={githubQuery.isFetching || adminQuery.isFetching}
            >
              <FaSync
                className={cn(
                  'h-3.5 w-3.5',
                  (githubQuery.isFetching || adminQuery.isFetching) && 'animate-spin',
                )}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">{t('dashboard.refresh')}</span>
            </Button>

            <Link to="/projects" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
              <ExternalIcon className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{t('dashboard.viewProjectsPage')}</span>
            </Link>
          </div>
        </header>

        <main className="flex-1 space-y-6 p-4 sm:p-8">
          {feedback && (
            <div
              role="status"
              className={cn(
                'rounded-xl border px-4 py-3 text-sm',
                feedback.type === 'success'
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  : 'border-red-500/40 bg-red-500/10 text-red-400',
              )}
            >
              {feedback.text}
            </div>
          )}

          {githubQuery.isError && (
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-300">
              {t('dashboard.messages.githubError')}
            </div>
          )}

          {adminQuery.isError &&
            !(adminQuery.error instanceof ApiError && adminQuery.error.status === 403) && (
              <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-400">
                {adminQuery.error instanceof Error
                  ? adminQuery.error.message
                  : t('dashboard.messages.apiError')}
              </div>
            )}

          {(githubQuery.isLoading || adminQuery.isLoading) && (
            <div className="flex items-center justify-center py-16">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-border border-t-primary" />
            </div>
          )}

          {!adminQuery.isLoading && activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                <Card className="p-5">
                  <p className="text-xs font-medium text-text-muted">{t('dashboard.stats.total')}</p>
                  <p className="mt-1 font-display text-3xl font-extrabold text-text">{stats.total}</p>
                </Card>
                <Card className="border-emerald-500/30 p-5">
                  <p className="text-xs font-medium text-text-muted">{t('dashboard.stats.visible')}</p>
                  <p className="mt-1 font-display text-3xl font-extrabold text-emerald-400">
                    {stats.published}
                  </p>
                </Card>
                <Card className="p-5">
                  <p className="text-xs font-medium text-text-muted">{t('dashboard.stats.hidden')}</p>
                  <p className="mt-1 font-display text-3xl font-extrabold text-text-muted">
                    {stats.hidden}
                  </p>
                </Card>
                <Card className="p-5">
                  <p className="text-xs font-medium text-text-muted">
                    {t('dashboard.stats.languages')}
                  </p>
                  <p className="mt-1 font-display text-3xl font-extrabold text-primary">
                    {stats.langs}
                  </p>
                </Card>
              </div>

              <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.5fr_1fr]">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between gap-4">
                    <div>
                      <CardTitle>{t('dashboard.overview.recentPublished')}</CardTitle>
                      <CardDescription>{t('dashboard.overview.recentPublishedDesc')}</CardDescription>
                    </div>
                    <Button size="sm" variant="secondary" onClick={() => setActiveTab('repos')}>
                      {t('dashboard.overview.manageAll')}
                    </Button>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {visibleRows.length === 0 ? (
                      <p className="text-sm text-text-muted">{t('dashboard.emptyPublished')}</p>
                    ) : (
                      visibleRows.map((row, idx) => (
                        <div
                          key={row.repoName}
                          className="flex items-center justify-between gap-4 rounded-xl border border-border bg-background p-3.5"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-primary">#{idx + 1}</span>
                              <p className="truncate text-sm font-semibold text-text">{row.title}</p>
                            </div>
                            <p className="mt-0.5 truncate text-xs text-text-muted">{row.description}</p>
                          </div>
                          <Badge variant={STATUS_BADGE_VARIANT[row.status]}>
                            {t(`projects.status.${row.status}`)}
                          </Badge>
                        </div>
                      ))
                    )}
                  </CardContent>
                </Card>

                <div className="space-y-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>{t('dashboard.overview.languageBreakdown')}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {availableLanguages.slice(0, 6).map((lang) => {
                        const pct = stats.total ? Math.round((lang.count / stats.total) * 100) : 0;
                        return (
                          <div key={lang.name}>
                            <div className="mb-1 flex items-center justify-between text-xs">
                              <span className="font-medium text-text">{lang.name}</span>
                              <span className="text-text-muted">
                                {lang.count} ({pct}%)
                              </span>
                            </div>
                            <div className="h-1.5 overflow-hidden rounded-full bg-surface-2">
                              <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </CardContent>
                  </Card>

                  <Card className="border-primary/25 bg-primary/5">
                    <CardHeader>
                      <CardTitle className="text-base">{t('dashboard.overview.quickTipsTitle')}</CardTitle>
                      <CardDescription>{t('dashboard.overview.quickTipsDesc')}</CardDescription>
                    </CardHeader>
                  </Card>
                </div>
              </div>
            </div>
          )}

          {!adminQuery.isLoading && activeTab === 'repos' && (
            <div className="space-y-5">
              <div className="flex flex-col gap-3 rounded-2xl border border-border bg-surface p-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="relative flex-1">
                  <FaSearch
                    className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-text-muted"
                    aria-hidden="true"
                  />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={t('dashboard.searchPlaceholder')}
                    className="pl-10"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={languageFilter}
                    onChange={(e) => setLanguageFilter(e.target.value)}
                    aria-label={t('dashboard.allLanguages')}
                    className="h-9 rounded-xl border border-border bg-background px-3 text-xs font-medium text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <option value="all">{t('dashboard.allLanguages')}</option>
                    {availableLanguages.map((lang) => (
                      <option key={lang.name} value={lang.name}>
                        {lang.name} ({lang.count})
                      </option>
                    ))}
                  </select>

                  {(['all', 'visible', 'hidden', 'archivedOrFork'] as DashboardFilter[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setFilter(key)}
                      className={cn(
                        'rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors',
                        filter === key
                          ? 'border-primary bg-primary text-white'
                          : 'border-border bg-background text-text-muted hover:border-primary/40 hover:text-text',
                      )}
                    >
                      {t(`dashboard.filters.${key}`)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                {filteredRows.length === 0 ? (
                  <Card className="p-10 text-center text-sm text-text-muted">
                    {t('dashboard.empty')}
                  </Card>
                ) : (
                  filteredRows.map((row) => renderRepoCard(row, true))
                )}
              </div>
            </div>
          )}

          {!adminQuery.isLoading && activeTab === 'published' && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-xl font-bold text-text">
                  {t('dashboard.publishedSection.title')}
                </h2>
                <p className="mt-1 text-sm text-text-muted">
                  {t('dashboard.publishedSection.subtitle')}
                </p>
              </div>

              {visibleRows.length === 0 ? (
                <Card className="p-10 text-center text-sm text-text-muted">
                  <p>{t('dashboard.emptyPublished')}</p>
                  <Button className="mt-4" size="sm" onClick={() => setActiveTab('repos')}>
                    {t('dashboard.overview.manageAll')}
                  </Button>
                </Card>
              ) : (
                <div className="space-y-4">{visibleRows.map((row) => renderRepoCard(row, true))}</div>
              )}
            </div>
          )}

          {!adminQuery.isLoading && activeTab === 'settings' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FaUserShield className="h-4 w-4 text-primary" aria-hidden="true" />
                    {t('dashboard.settingsSection.accountTitle')}
                  </CardTitle>
                  <CardDescription>{t('dashboard.settingsSection.accountDesc')}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <div className="flex items-center justify-between rounded-xl border border-border bg-background px-4 py-3">
                    <span className="text-text-muted">{t('dashboard.auth.emailLabel')}</span>
                    <span className="font-medium text-text">{userEmail}</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-border bg-background px-4 py-3">
                    <span className="text-text-muted">{t('dashboard.settingsSection.roleLabel')}</span>
                    <Badge variant="success">{t('dashboard.settingsSection.roleAdmin')}</Badge>
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => client.signOut()}
                    className="mt-2 w-full text-red-400 hover:border-red-500/40"
                  >
                    <FaSignOutAlt className="h-4 w-4" aria-hidden="true" />
                    {t('dashboard.signOut')}
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FaDatabase className="h-4 w-4 text-primary" aria-hidden="true" />
                    {t('dashboard.settingsSection.sourceTitle')}
                  </CardTitle>
                  <CardDescription>{t('dashboard.settingsSection.sourceDesc')}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <div className="flex items-center justify-between rounded-xl border border-border bg-background px-4 py-3">
                    <span className="text-text-muted">{t('dashboard.settingsSection.githubUser')}</span>
                    <span className="font-mono font-medium text-text">
                      {import.meta.env.VITE_GITHUB_USERNAME || profile.githubUsername}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-border bg-background px-4 py-3">
                    <span className="text-text-muted">{t('dashboard.settingsSection.database')}</span>
                    <Badge>Neon Lakebase Postgres</Badge>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-border bg-background px-4 py-3">
                    <span className="text-text-muted">{t('dashboard.settingsSection.authMode')}</span>
                    <Badge variant="secondary">Neon Auth (Sign-In Only)</Badge>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

function DashboardWithAuth({ client }: { client: NonNullAuthClient }) {
  const session = client.useSession();

  if (session.isPending) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-border border-t-primary" />
      </div>
    );
  }

  if (!session.data?.user) {
    return <AuthScreen client={client} />;
  }

  return <DashboardWorkspace client={client} userEmail={session.data.user.email} />;
}

export default function DashboardPage() {
  const { t } = useTranslation();
  const configured = isNeonAuthConfigured && isPortfolioApiConfigured() && authClient !== null;

  return (
    <>
      <SEO title={t('dashboard.title')} path="/dashboard" noIndex />
      {configured && authClient ? (
        <DashboardWithAuth client={authClient} />
      ) : (
        <section className="section-container flex min-h-dvh items-center justify-center py-16">
          <Card className="w-full max-w-lg text-center">
            <CardHeader>
              <CardTitle>{t('dashboard.notConfiguredTitle')}</CardTitle>
              <CardDescription>{t('dashboard.notConfiguredText')}</CardDescription>
            </CardHeader>
            <CardContent className="flex justify-center gap-3">
              <Button variant="secondary" onClick={() => window.location.reload()}>
                <FaRedo className="h-3.5 w-3.5" aria-hidden="true" />
                {t('dashboard.refresh')}
              </Button>
              <Link to="/" className={buttonVariants({ variant: 'primary' })}>
                {t('dashboard.backToSite')}
              </Link>
            </CardContent>
          </Card>
        </section>
      )}
    </>
  );
}
