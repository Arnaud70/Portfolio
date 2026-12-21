import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { SocialLinks } from '@/components/common/SocialLinks';
import { useSiteContent } from '@/hooks/useSiteContent';
import { pickLocalized, pickLocalizedList } from '@/lib/defaultSiteContent';

const ROLE_DISPLAY_MS = 2400;

export function Hero() {
  const { i18n } = useTranslation();
  const { content } = useSiteContent();
  const roles = pickLocalizedList(content.hero.roles, i18n.language);
  const [roleIndex, setRoleIndex] = useState(0);
  const prefersReducedMotion = useReducedMotion();
  const [zoomOpen, setZoomOpen] = useState(false);

  useEffect(() => {
    if (roles.length <= 1) return;
    const id = window.setInterval(
      () => setRoleIndex((i) => (i + 1) % roles.length),
      ROLE_DISPLAY_MS,
    );
    return () => window.clearInterval(id);
  }, [roles.length]);

  const avatarSrc = content.hero.avatarUrl || '/images/avatar.jpg';
  const hasLocalWebp = avatarSrc.startsWith('/') && avatarSrc.endsWith('.jpg');

  return (
    <section
      id="home"
      className="relative flex min-h-[calc(100dvh-6rem)] items-center overflow-hidden"
      aria-label="Introduction"
    >
      {/* Decorative gradient glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 right-0 h-[32rem] w-[32rem] rounded-full bg-primary/20 blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-40 left-0 h-[28rem] w-[28rem] rounded-full bg-secondary/20 blur-[120px]"
      />

      <div className="section-container grid grid-cols-1 items-center gap-14 py-20 lg:grid-cols-[1.2fr_0.8fr]">
        <div>
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-lg font-medium text-text-muted"
          >
            {pickLocalized(content.hero.greeting, i18n.language)}
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="mt-2 font-display text-4xl font-extrabold leading-tight sm:text-5xl lg:text-6xl"
          >
            <span className="text-gradient">{content.hero.fullName}</span>
          </motion.h1>

          <div className="mt-4 h-10 sm:h-12">
            <AnimatePresence mode="wait">
              <motion.p
                key={prefersReducedMotion ? 'static' : roleIndex % Math.max(roles.length, 1)}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.4 }}
                className="font-display text-2xl font-semibold text-primary sm:text-3xl"
              >
                {roles[roleIndex % Math.max(roles.length, 1)] ?? ''}
              </motion.p>
            </AnimatePresence>
          </div>

          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="mt-6 max-w-xl text-balance text-base text-text-muted sm:text-lg"
          >
            {pickLocalized(content.hero.description, i18n.language)}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="mt-8 flex flex-wrap items-center gap-4"
          >
            <Button
              size="lg"
              onClick={() => document.getElementById('projects')?.scrollIntoView({ behavior: 'smooth' })}
            >
              {pickLocalized(content.hero.ctaProjects, i18n.language)}
            </Button>
            <Button size="lg" variant="secondary" onClick={() => window.open(content.hero.cvUrl, '_blank')}>
              {pickLocalized(content.hero.ctaCv, i18n.language)}
            </Button>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="mt-10"
          >
            <SocialLinks />
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className="relative mx-auto aspect-square w-full max-w-sm"
        >
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 animate-[float_6s_ease-in-out_infinite] rounded-[2rem] bg-gradient-to-tr from-primary via-secondary to-accent opacity-30 blur-2xl"
          />
          <div className="h-full w-full overflow-hidden rounded-[2rem] border border-border bg-surface shadow-glow">
            <picture>
              {hasLocalWebp && (
                <source srcSet={avatarSrc.replace(/\.jpg$/, '.webp')} type="image/webp" />
              )}
              <button
                type="button"
                onClick={() => setZoomOpen(true)}
                aria-label="Agrandir l'avatar"
                className="h-full w-full"
              >
                <img
                  src={avatarSrc}
                  alt={content.hero.fullName}
                  className="h-full w-full object-cover"
                  loading="eager"
                  fetchPriority="high"
                  width={480}
                  height={480}
                />
              </button>
            </picture>
          </div>
        </motion.div>
        {zoomOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-6"
            onClick={() => setZoomOpen(false)}
          >
            <div className="relative max-h-[90vh] max-w-[90vw]">
              <img
                src={avatarSrc}
                alt={content.hero.fullName}
                className="max-h-[90vh] max-w-[90vw] rounded-lg object-contain"
                onClick={(e) => e.stopPropagation()}
              />
              <button
                type="button"
                onClick={() => setZoomOpen(false)}
                className="absolute right-2 top-2 rounded-md bg-black/50 px-3 py-1 text-sm text-white"
              >
                Fermer
              </button>
            </div>
          </motion.div>
        )}
      </div>
    </section>
  );
}
