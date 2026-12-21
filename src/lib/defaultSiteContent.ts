import frCommon from '@/i18n/locales/fr/common.json';
import enCommon from '@/i18n/locales/en/common.json';
import { getExperienceItems } from '@/data/experience';
import {
  certificationItems,
  languages,
  profile,
  serviceItems,
  skillCategories,
  socialLinks,
  softSkills,
} from '@/data/profile';
import type { Locale, LocalizedList, LocalizedText, SiteContentConfig } from '@/types';

function readKey(obj: Record<string, unknown>, path: string): string {
  const parts = path.split('.');
  let cur: unknown = obj;
  for (const part of parts) {
    if (!cur || typeof cur !== 'object') return path;
    cur = (cur as Record<string, unknown>)[part];
  }
  return typeof cur === 'string' ? cur : path;
}

export function getDefaultSiteContent(): SiteContentConfig {
  const expFr = getExperienceItems('fr');
  const expEn = getExperienceItems('en');
  const expEnMap = new Map(expEn.map((item) => [item.id, item]));

  return {
    brand: {
      brandPrefix: 'ARNAUD',
      brandSuffix: 'A.',
      footerBrandPrefix: 'A.',
      footerBrandSuffix: 'Afedikou',
      logoUrl: '/logo.jpg',
      showLogoInNav: true,
      seoTitle: {
        fr: frCommon.meta.title,
        en: enCommon.meta.title,
      },
      seoDescription: {
        fr: frCommon.meta.description,
        en: enCommon.meta.description,
      },
      ogCoverUrl: '/images/og-cover.jpg',
    },
    hero: {
      greeting: {
        fr: frCommon.hero.greeting,
        en: enCommon.hero.greeting,
      },
      fullName: profile.fullName,
      roles: {
        fr: [...frCommon.hero.roles],
        en: [...enCommon.hero.roles],
      },
      description: {
        fr: frCommon.hero.description,
        en: enCommon.hero.description,
      },
      avatarUrl: profile.avatarUrl,
      ctaProjects: {
        fr: frCommon.hero.ctaProjects,
        en: enCommon.hero.ctaProjects,
      },
      ctaCv: {
        fr: frCommon.hero.ctaCv,
        en: enCommon.hero.ctaCv,
      },
      cvUrl: profile.cvUrl,
    },
    about: {
      title: {
        fr: frCommon.about.title,
        en: enCommon.about.title,
      },
      subtitle: {
        fr: frCommon.about.subtitle,
        en: enCommon.about.subtitle,
      },
      paragraphs: {
        fr: [
          frCommon.about.paragraph1,
          frCommon.about.paragraph2,
          frCommon.about.paragraph3,
        ],
        en: [
          enCommon.about.paragraph1,
          enCommon.about.paragraph2,
          enCommon.about.paragraph3,
        ],
      },
      softSkills: {
        fr: [...softSkills],
        en: [...softSkills],
      },
      languages: languages.map((l) => ({ ...l })),
      stats: [
        {
          id: 'projects',
          value: 20,
          suffix: '+',
          label: { fr: frCommon.about.stats.projects, en: enCommon.about.stats.projects },
        },
        {
          id: 'experience',
          value: 3,
          suffix: '+',
          label: { fr: frCommon.about.stats.experience, en: enCommon.about.stats.experience },
        },
        {
          id: 'technologies',
          value: 15,
          suffix: '+',
          label: { fr: frCommon.about.stats.technologies, en: enCommon.about.stats.technologies },
        },
        {
          id: 'satisfaction',
          value: 100,
          suffix: '%',
          label: { fr: frCommon.about.stats.satisfaction, en: enCommon.about.stats.satisfaction },
        },
      ],
    },
    skills: {
      title: {
        fr: frCommon.skills.title,
        en: enCommon.skills.title,
      },
      subtitle: {
        fr: frCommon.skills.subtitle,
        en: enCommon.skills.subtitle,
      },
      categories: skillCategories.map((cat) => ({
        id: cat.id,
        icon: cat.icon,
        title: {
          fr: readKey(frCommon as unknown as Record<string, unknown>, cat.titleKey),
          en: readKey(enCommon as unknown as Record<string, unknown>, cat.titleKey),
        },
        skills: cat.skills.map((s) => ({ ...s })),
      })),
    },
    experience: {
      title: {
        fr: frCommon.experience.title,
        en: enCommon.experience.title,
      },
      subtitle: {
        fr: frCommon.experience.subtitle,
        en: enCommon.experience.subtitle,
      },
      items: expFr.map((item) => {
        const enItem = expEnMap.get(item.id);
        return {
          id: item.id,
          type: item.type,
          title: {
            fr: item.titleKey,
            en: enItem?.titleKey ?? item.titleKey,
          },
          organization: {
            fr: item.organizationKey,
            en: enItem?.organizationKey ?? item.organizationKey,
          },
          period: {
            fr: item.periodKey,
            en: enItem?.periodKey ?? item.periodKey,
          },
          description: {
            fr: item.descriptionKey,
            en: enItem?.descriptionKey ?? item.descriptionKey,
          },
          tags: [...(item.tags ?? [])],
        };
      }),
    },
    projectsSection: {
      title: {
        fr: frCommon.projects.title,
        en: enCommon.projects.title,
      },
      subtitle: {
        fr: frCommon.projects.subtitle,
        en: enCommon.projects.subtitle,
      },
    },
    services: {
      title: {
        fr: frCommon.services.title,
        en: enCommon.services.title,
      },
      subtitle: {
        fr: frCommon.services.subtitle,
        en: enCommon.services.subtitle,
      },
      cta: {
        fr: frCommon.services.cta,
        en: enCommon.services.cta,
      },
      items: serviceItems.map((svc) => ({
        id: svc.id,
        icon: svc.icon,
        title: {
          fr: readKey(frCommon as unknown as Record<string, unknown>, svc.titleKey),
          en: readKey(enCommon as unknown as Record<string, unknown>, svc.titleKey),
        },
        description: {
          fr: readKey(frCommon as unknown as Record<string, unknown>, svc.descriptionKey),
          en: readKey(enCommon as unknown as Record<string, unknown>, svc.descriptionKey),
        },
      })),
    },
    certifications: {
      title: {
        fr: frCommon.certifications.title,
        en: enCommon.certifications.title,
      },
      subtitle: {
        fr: frCommon.certifications.subtitle,
        en: enCommon.certifications.subtitle,
      },
      emptyText: {
        fr: frCommon.certifications.empty,
        en: enCommon.certifications.empty,
      },
      items: certificationItems.map((c) => ({ ...c })),
    },
    githubSection: {
      title: {
        fr: frCommon.github.title,
        en: enCommon.github.title,
      },
      subtitle: {
        fr: frCommon.github.subtitle,
        en: enCommon.github.subtitle,
      },
      username: profile.githubUsername,
    },
    contactFooter: {
      title: {
        fr: frCommon.contact.title,
        en: enCommon.contact.title,
      },
      subtitle: {
        fr: frCommon.contact.subtitle,
        en: enCommon.contact.subtitle,
      },
      email: profile.email,
      phone: profile.phone,
      whatsapp: profile.whatsapp,
      location: profile.location,
      linkedinUrl: profile.linkedinUrl,
      socialLinks: socialLinks.map((s) => ({ ...s })),
      footerTagline: {
        fr: frCommon.footer.tagline,
        en: enCommon.footer.tagline,
      },
      footerRights: {
        fr: frCommon.footer.rights,
        en: enCommon.footer.rights,
      },
    },
  };
}

export function mergeSiteContent(
  overrides: Partial<SiteContentConfig> | null | undefined,
): SiteContentConfig {
  const defaults = getDefaultSiteContent();
  if (!overrides) return defaults;

  return {
    brand: { ...defaults.brand, ...overrides.brand },
    hero: { ...defaults.hero, ...overrides.hero },
    about: { ...defaults.about, ...overrides.about },
    skills: { ...defaults.skills, ...overrides.skills },
    experience: { ...defaults.experience, ...overrides.experience },
    projectsSection: { ...defaults.projectsSection, ...overrides.projectsSection },
    services: { ...defaults.services, ...overrides.services },
    certifications: { ...defaults.certifications, ...overrides.certifications },
    githubSection: { ...defaults.githubSection, ...overrides.githubSection },
    contactFooter: { ...defaults.contactFooter, ...overrides.contactFooter },
  };
}

export function resolveLocale(lang: string | undefined): Locale {
  return lang?.toLowerCase().startsWith('en') ? 'en' : 'fr';
}

export function pickLocalized(text: LocalizedText, lang: string | undefined): string {
  const loc = resolveLocale(lang);
  return text[loc]?.trim() || text.fr || text.en || '';
}

export function pickLocalizedList(list: LocalizedList, lang: string | undefined): string[] {
  const loc = resolveLocale(lang);
  const items = list[loc]?.filter((s) => s.trim().length > 0);
  if (items && items.length > 0) return items;
  return list.fr?.length ? list.fr : list.en ?? [];
}
