import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { GithubRepo } from '@/lib/github';
import type { ProjectCategory, ProjectStatus } from '@/types';

export interface OverviewRepoMetric {
  repoName: string;
  visible: boolean;
  category: ProjectCategory;
  status: ProjectStatus;
  repo?: GithubRepo;
}

const LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: '#3178c6',
  JavaScript: '#f7df1e',
  Python: '#3776ab',
  PHP: '#777bb4',
  HTML: '#e34c26',
  CSS: '#264de4',
  Java: '#b07219',
  C: '#64748b',
  'C++': '#f34b7d',
  'C#': '#178600',
  Dart: '#00b4ab',
  Shell: '#89e051',
};

const CATEGORY_ORDER: ProjectCategory[] = ['web', 'mobile', 'desktop', 'design'];

const STATUS_META: Array<{ key: ProjectStatus; color: string }> = [
  { key: 'live', color: '#10b981' },
  { key: 'in-progress', color: '#f59e0b' },
  { key: 'concept', color: '#6366f1' },
  { key: 'archived', color: '#64748b' },
];

function buildSmoothPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cx = (p0.x + p1.x) / 2;
    d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

export function OverviewCharts({
  rows,
  languages,
}: {
  rows: OverviewRepoMetric[];
  languages: Array<{ name: string; count: number }>;
}) {
  const { t, i18n } = useTranslation();
  const [hoveredDonut, setHoveredDonut] = useState<string | null>(null);
  const [hoveredMonthIdx, setHoveredMonthIdx] = useState<number | null>(null);
  const [hoveredCategory, setHoveredCategory] = useState<ProjectCategory | null>(null);
  const [hoveredLang, setHoveredLang] = useState<string | null>(null);

  const total = rows.length;
  const visibleCount = rows.filter((r) => r.visible).length;

  // 1. Donut data: visibility breakdown
  const visibilitySegments = useMemo(() => {
    const hiddenRegular = rows.filter((r) => !r.visible && !r.repo?.fork && !r.repo?.archived).length;
    const hiddenForkOrArchived = rows.filter(
      (r) => !r.visible && (r.repo?.fork || r.repo?.archived),
    ).length;

    return [
      {
        id: 'visible',
        label: t('dashboard.charts.published'),
        value: visibleCount,
        color: '#10b981',
      },
      {
        id: 'hidden',
        label: t('dashboard.charts.hiddenActive'),
        value: hiddenRegular,
        color: '#3b82f6',
      },
      {
        id: 'archived',
        label: t('dashboard.charts.forksArchived'),
        value: hiddenForkOrArchived,
        color: '#64748b',
      },
    ];
  }, [rows, visibleCount, t]);

  // 2. Activity timeline over last 8 months based on repo pushed_at
  const monthlyActivity = useMemo(() => {
    const monthCounts = new Map<string, number>();
    let latestTime = 0;

    rows.forEach((row) => {
      const ts = row.repo?.pushed_at;
      if (!ts) return;
      const d = new Date(ts);
      if (Number.isNaN(d.getTime())) return;
      if (d.getTime() > latestTime) latestTime = d.getTime();
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
      monthCounts.set(key, (monthCounts.get(key) ?? 0) + 1);
    });

    const anchor = latestTime > 0 ? new Date(latestTime) : new Date();
    const months: Array<{ key: string; label: string; count: number }> = [];
    const localeTag = i18n.language.startsWith('en') ? 'en-US' : 'fr-FR';

    for (let i = 7; i >= 0; i--) {
      const d = new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth() - i, 1));
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
      const label = new Intl.DateTimeFormat(localeTag, { month: 'short' })
        .format(d)
        .replace('.', '');
      months.push({ key, label, count: monthCounts.get(key) ?? 0 });
    }

    return months;
  }, [rows, i18n.language]);

  // 3. Category breakdown: total vs published
  const categoryStats = useMemo(() => {
    return CATEGORY_ORDER.map((cat) => {
      const items = rows.filter((r) => r.category === cat);
      return {
        category: cat,
        label: t(`projects.filters.${cat}`),
        total: items.length,
        published: items.filter((r) => r.visible).length,
      };
    });
  }, [rows, t]);

  // 4. Status breakdown
  const statusStats = useMemo(() => {
    return STATUS_META.map((meta) => ({
      ...meta,
      label: t(`projects.status.${meta.key}`),
      count: rows.filter((r) => r.status === meta.key).length,
    }));
  }, [rows, t]);

  // Donut SVG geometry
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let runningOffset = 0;
  const donutArcs = visibilitySegments.map((seg) => {
    const ratio = total > 0 ? seg.value / total : 0;
    const dash = ratio * circumference;
    const arc = {
      ...seg,
      dash,
      offset: runningOffset,
      pct: total > 0 ? Math.round(ratio * 100) : 0,
    };
    runningOffset += dash;
    return arc;
  });

  const activeDonut = donutArcs.find((a) => a.id === hoveredDonut);
  const publishedPct = total > 0 ? Math.round((visibleCount / total) * 100) : 0;

  // Area chart geometry
  const chartW = 540;
  const chartH = 190;
  const padX = 28;
  const padTop = 18;
  const padBottom = 30;
  const maxMonthCount = Math.max(2, ...monthlyActivity.map((m) => m.count));
  const plotH = chartH - padTop - padBottom;
  const plotW = chartW - padX * 2;

  const linePoints = monthlyActivity.map((m, idx) => {
    const x =
      monthlyActivity.length > 1
        ? padX + (idx / (monthlyActivity.length - 1)) * plotW
        : padX + plotW / 2;
    const y = padTop + plotH - (m.count / maxMonthCount) * plotH;
    return { x, y, ...m };
  });

  const linePath = buildSmoothPath(linePoints);
  const areaPath =
    linePoints.length > 0
      ? `${linePath} L ${linePoints[linePoints.length - 1].x} ${padTop + plotH} L ${linePoints[0].x} ${padTop + plotH} Z`
      : '';

  const maxCatTotal = Math.max(1, ...categoryStats.map((c) => c.total));
  const totalLangRepos = languages.reduce((acc, l) => acc + l.count, 0) || 1;

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
      {/* 1. Area Chart: GitHub Monthly Activity */}
      <Card className="overflow-hidden">
        <CardHeader className="flex flex-row items-start justify-between gap-4 pb-2">
          <div>
            <CardTitle className="text-base">{t('dashboard.charts.activityTitle')}</CardTitle>
            <CardDescription>{t('dashboard.charts.activityDesc')}</CardDescription>
          </div>
          {hoveredMonthIdx !== null && linePoints[hoveredMonthIdx] && (
            <span className="rounded-lg border border-primary/30 bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
              {linePoints[hoveredMonthIdx].label} : {linePoints[hoveredMonthIdx].count}
            </span>
          )}
        </CardHeader>
        <CardContent>
          <div className="w-full">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="h-52 w-full overflow-visible"
              role="img"
              aria-label={t('dashboard.charts.activityTitle')}
            >
              <defs>
                <linearGradient id="overviewActivityFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.38" />
                  <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.0" />
                </linearGradient>
                <linearGradient id="overviewActivityStroke" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#3b82f6" />
                  <stop offset="50%" stopColor="#6366f1" />
                  <stop offset="100%" stopColor="#06b6d4" />
                </linearGradient>
              </defs>

              {[0, 0.5, 1].map((step) => {
                const y = padTop + plotH * (1 - step);
                const val = Math.round(maxMonthCount * step);
                return (
                  <g key={step}>
                    <line
                      x1={padX}
                      y1={y}
                      x2={chartW - padX}
                      y2={y}
                      stroke="currentColor"
                      className="text-border"
                      strokeDasharray="4 4"
                      strokeWidth="1"
                    />
                    <text
                      x={padX - 8}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-text-muted text-[10px]"
                    >
                      {val}
                    </text>
                  </g>
                );
              })}

              {areaPath && <path d={areaPath} fill="url(#overviewActivityFill)" />}
              {linePath && (
                <path
                  d={linePath}
                  fill="none"
                  stroke="url(#overviewActivityStroke)"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              )}

              {linePoints.map((pt, idx) => {
                const isHovered = hoveredMonthIdx === idx;
                return (
                  <g
                    key={pt.key}
                    onMouseEnter={() => setHoveredMonthIdx(idx)}
                    onMouseLeave={() => setHoveredMonthIdx(null)}
                    className="cursor-pointer"
                  >
                    {isHovered && (
                      <line
                        x1={pt.x}
                        y1={padTop}
                        x2={pt.x}
                        y2={padTop + plotH}
                        stroke="#3b82f6"
                        strokeOpacity="0.35"
                        strokeDasharray="3 3"
                      />
                    )}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isHovered ? 6 : 4}
                      fill={isHovered ? '#06b6d4' : '#3b82f6'}
                      stroke="var(--color-surface)"
                      strokeWidth="2"
                    />
                    <circle cx={pt.x} cy={pt.y} r={16} fill="transparent" />
                    <text
                      x={pt.x}
                      y={chartH - 8}
                      textAnchor="middle"
                      className={
                        isHovered
                          ? 'fill-text text-[11px] font-semibold'
                          : 'fill-text-muted text-[10px]'
                      }
                    >
                      {pt.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </CardContent>
      </Card>

      {/* 2. Donut Chart: Publication & Status Distribution */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">{t('dashboard.charts.visibilityTitle')}</CardTitle>
          <CardDescription>{t('dashboard.charts.visibilityDesc')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex flex-col items-center gap-6 sm:flex-row">
            <div className="relative flex h-40 w-40 shrink-0 items-center justify-center">
              <svg viewBox="0 0 144 144" className="h-full w-full -rotate-90">
                <circle
                  cx="72"
                  cy="72"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  className="text-surface-2"
                  strokeWidth="16"
                />
                {donutArcs.map((arc) => {
                  if (arc.value === 0) return null;
                  const active = hoveredDonut === arc.id;
                  return (
                    <circle
                      key={arc.id}
                      cx="72"
                      cy="72"
                      r={radius}
                      fill="none"
                      stroke={arc.color}
                      strokeWidth={active ? 19 : 16}
                      strokeDasharray={`${arc.dash} ${circumference}`}
                      strokeDashoffset={-arc.offset}
                      strokeLinecap="butt"
                      onMouseEnter={() => setHoveredDonut(arc.id)}
                      onMouseLeave={() => setHoveredDonut(null)}
                      className="cursor-pointer transition-all duration-200"
                    />
                  );
                })}
              </svg>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-display text-2xl font-extrabold text-text">
                  {activeDonut ? `${activeDonut.pct}%` : `${publishedPct}%`}
                </span>
                <span className="max-w-24 truncate text-[11px] font-medium text-text-muted">
                  {activeDonut ? activeDonut.label : t('dashboard.charts.published')}
                </span>
              </div>
            </div>

            <div className="w-full flex-1 space-y-2.5">
              {donutArcs.map((arc) => (
                <div
                  key={arc.id}
                  onMouseEnter={() => setHoveredDonut(arc.id)}
                  onMouseLeave={() => setHoveredDonut(null)}
                  className="flex cursor-pointer items-center justify-between rounded-xl border border-border bg-background px-3.5 py-2 transition-colors hover:border-primary/40"
                >
                  <span className="flex items-center gap-2.5 text-xs font-medium text-text">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: arc.color }}
                    />
                    {arc.label}
                  </span>
                  <span className="text-xs font-semibold text-text-muted">
                    {arc.value} ({arc.pct}%)
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 border-t border-border pt-4 sm:grid-cols-4">
            {statusStats.map((st) => (
              <div
                key={st.key}
                className="rounded-xl border border-border bg-background px-3 py-2 text-center"
              >
                <div className="flex items-center justify-center gap-1.5 text-[11px] text-text-muted">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: st.color }}
                  />
                  <span>{st.label}</span>
                </div>
                <p className="mt-0.5 font-display text-lg font-bold text-text">{st.count}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* 3. Bar Chart: Categories (Total vs Published) */}
      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-4 pb-2">
          <div>
            <CardTitle className="text-base">{t('dashboard.charts.categoriesTitle')}</CardTitle>
            <CardDescription>{t('dashboard.charts.categoriesDesc')}</CardDescription>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-text-muted">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-primary/45" />
              {t('dashboard.charts.totalLabel')}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
              {t('dashboard.charts.published')}
            </span>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex h-52 items-end justify-around gap-4 pt-6">
            {categoryStats.map((cat) => {
              const totalHeightPct = Math.max(6, Math.round((cat.total / maxCatTotal) * 100));
              const pubHeightPct = cat.published > 0 ? Math.max(6, Math.round((cat.published / maxCatTotal) * 100)) : 0;
              const isHovered = hoveredCategory === cat.category;

              return (
                <div
                  key={cat.category}
                  onMouseEnter={() => setHoveredCategory(cat.category)}
                  onMouseLeave={() => setHoveredCategory(null)}
                  className="flex h-full flex-1 flex-col items-center justify-end gap-2"
                >
                  <span className="text-[11px] font-semibold text-text-muted">
                    {isHovered ? `${cat.published}/${cat.total}` : cat.total}
                  </span>
                  <div className="flex h-36 w-full max-w-16 items-end justify-center gap-1.5">
                    <div
                      className="w-5 rounded-t-md bg-primary/45 transition-all duration-300"
                      style={{ height: `${cat.total > 0 ? totalHeightPct : 3}%` }}
                      title={`${cat.label} (${t('dashboard.charts.totalLabel')}): ${cat.total}`}
                    />
                    <div
                      className="w-5 rounded-t-md bg-emerald-500 transition-all duration-300"
                      style={{ height: `${pubHeightPct}%` }}
                      title={`${cat.label} (${t('dashboard.charts.published')}): ${cat.published}`}
                    />
                  </div>
                  <span className="text-xs font-medium text-text">{cat.label}</span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* 4. Language Stacked Bar + Breakdown */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">{t('dashboard.overview.languageBreakdown')}</CardTitle>
          <CardDescription>{t('dashboard.charts.languagesDesc')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Stacked progress bar */}
          <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-surface-2">
            {languages.slice(0, 7).map((lang) => {
              const pct = (lang.count / totalLangRepos) * 100;
              const color = LANGUAGE_COLORS[lang.name] ?? '#3b82f6';
              return (
                <div
                  key={lang.name}
                  style={{ width: `${pct}%`, backgroundColor: color }}
                  onMouseEnter={() => setHoveredLang(lang.name)}
                  onMouseLeave={() => setHoveredLang(null)}
                  className="h-full transition-opacity"
                  title={`${lang.name}: ${lang.count}`}
                />
              );
            })}
          </div>

          <div className="space-y-2.5">
            {languages.slice(0, 6).map((lang) => {
              const pct = Math.round((lang.count / totalLangRepos) * 100);
              const color = LANGUAGE_COLORS[lang.name] ?? '#3b82f6';
              const active = hoveredLang === lang.name;
              return (
                <div
                  key={lang.name}
                  onMouseEnter={() => setHoveredLang(lang.name)}
                  onMouseLeave={() => setHoveredLang(null)}
                  className={`rounded-lg px-2 py-1 transition-colors ${active ? 'bg-surface-2' : ''}`}
                >
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 font-medium text-text">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: color }}
                        aria-hidden="true"
                      />
                      {lang.name}
                    </span>
                    <span className="text-text-muted">
                      {lang.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-surface-2">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${pct}%`, backgroundColor: color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
