import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { AnimatedSection } from '@/components/common/AnimatedSection';
import { SectionHeading } from '@/components/common/SectionHeading';
import { ProjectCard } from '@/components/sections/ProjectCard';
import { buttonVariants } from '@/components/ui/button';
import { usePublishedProjects } from '@/hooks/useProjects';
import { useSiteContent } from '@/hooks/useSiteContent';
import { pickLocalized } from '@/lib/defaultSiteContent';

export function Projects() {
  const { t, i18n } = useTranslation();
  const { projects, isLoading, isError } = usePublishedProjects();
  const { content } = useSiteContent();

  return (
    <section id="projects" className="bg-surface/30 py-24 sm:py-32">
      <div className="section-container">
        <SectionHeading
          eyebrow={t('nav.projects')}
          title={pickLocalized(content.projectsSection.title, i18n.language)}
          subtitle={pickLocalized(content.projectsSection.subtitle, i18n.language)}
        />

        {isLoading && (
          <p className="text-center text-sm text-text-muted">{t('projects.loading')}</p>
        )}
        {isError && !isLoading && (
          <p className="text-center text-sm text-text-muted">{t('projects.error')}</p>
        )}
        {!isLoading && !isError && projects.length === 0 && (
          <p className="text-center text-sm text-text-muted">{t('projects.empty')}</p>
        )}

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project, idx) => (
            <ProjectCard key={project.id} project={project} index={idx} />
          ))}
        </div>

        <AnimatedSection className="mt-12 flex justify-center">
          <Link to="/projects" className={buttonVariants({ variant: 'secondary', size: 'lg' })}>
            {t('projects.viewAll')}
          </Link>
        </AnimatedSection>
      </div>
    </section>
  );
}
