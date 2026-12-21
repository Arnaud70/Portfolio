export type Theme = 'dark' | 'light';
export type Locale = 'fr' | 'en';

export interface LocalizedText {
  fr: string;
  en: string;
}

export interface LocalizedList {
  fr: string[];
  en: string[];
}

export interface SocialLink {
  id: string;
  label: string;
  url: string;
  icon: string; // key resolved to a react-icons component in SocialLinks.tsx
}

export type ProjectCategory = 'web' | 'mobile' | 'desktop' | 'design';

export type ProjectStatus = 'live' | 'in-progress' | 'archived' | 'concept';

export interface Project {
  id: string;
  slug: string;
  title: string;
  description: string;
  longDescription?: string;
  image: string;
  technologies: string[];
  githubUrl?: string;
  demoUrl?: string;
  category: ProjectCategory;
  status: ProjectStatus;
  featured?: boolean;
  stars?: number;
  updatedAt?: string;
}

export interface SkillItem {
  name: string;
  icon: string;
  level?: number; // 0-100, optional proficiency indicator
}

export interface SkillCategory {
  id: string;
  titleKey: string;
  icon: string;
  skills: SkillItem[];
}

export type ExperienceType = 'education' | 'project' | 'freelance' | 'internship';

export interface ExperienceItem {
  id: string;
  type: ExperienceType;
  titleKey: string;
  organizationKey: string;
  periodKey: string;
  descriptionKey: string;
  tags?: string[];
}

export interface ServiceItem {
  id: string;
  icon: string;
  titleKey: string;
  descriptionKey: string;
}

export interface CertificationItem {
  id: string;
  title: string;
  issuer: string;
  date: string;
  url?: string;
  image?: string;
}

export interface GithubProfileStats {
  publicRepos: number;
  followers: number;
  following: number;
  topLanguages: { name: string; percentage: number }[];
}

export interface ContactFormValues {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export interface ContactFormErrors {
  name?: string;
  email?: string;
  subject?: string;
  message?: string;
}

export interface CmsBrandConfig {
  brandPrefix: string;
  brandSuffix: string;
  footerBrandPrefix: string;
  footerBrandSuffix: string;
  logoUrl: string;
  showLogoInNav: boolean;
  seoTitle: LocalizedText;
  seoDescription: LocalizedText;
  ogCoverUrl: string;
}

export interface CmsHeroConfig {
  greeting: LocalizedText;
  fullName: string;
  roles: LocalizedList;
  description: LocalizedText;
  avatarUrl: string;
  ctaProjects: LocalizedText;
  ctaCv: LocalizedText;
  cvUrl: string;
}

export interface CmsAboutStat {
  id: string;
  value: number;
  suffix: string;
  label: LocalizedText;
}

export interface CmsAboutConfig {
  title: LocalizedText;
  subtitle: LocalizedText;
  paragraphs: LocalizedList;
  softSkills: LocalizedList;
  languages: Array<{ name: string; level: number }>;
  stats: CmsAboutStat[];
}

export interface CmsSkillCategory {
  id: string;
  title: LocalizedText;
  icon: string;
  skills: SkillItem[];
}

export interface CmsSkillsConfig {
  title: LocalizedText;
  subtitle: LocalizedText;
  categories: CmsSkillCategory[];
}

export interface CmsExperienceItem {
  id: string;
  type: ExperienceType;
  title: LocalizedText;
  organization: LocalizedText;
  period: LocalizedText;
  description: LocalizedText;
  tags: string[];
}

export interface CmsExperienceConfig {
  title: LocalizedText;
  subtitle: LocalizedText;
  items: CmsExperienceItem[];
}

export interface CmsServiceItem {
  id: string;
  icon: string;
  title: LocalizedText;
  description: LocalizedText;
}

export interface CmsServicesConfig {
  title: LocalizedText;
  subtitle: LocalizedText;
  cta: LocalizedText;
  items: CmsServiceItem[];
}

export interface CmsCertificationsConfig {
  title: LocalizedText;
  subtitle: LocalizedText;
  emptyText: LocalizedText;
  items: CertificationItem[];
}

export interface CmsProjectsSectionConfig {
  title: LocalizedText;
  subtitle: LocalizedText;
}

export interface CmsGithubConfig {
  title: LocalizedText;
  subtitle: LocalizedText;
  username: string;
}

export interface CmsContactFooterConfig {
  title: LocalizedText;
  subtitle: LocalizedText;
  email: string;
  phone: string;
  whatsapp: string;
  location: string;
  linkedinUrl: string;
  socialLinks: SocialLink[];
  footerTagline: LocalizedText;
  footerRights: LocalizedText;
}

export interface SiteContentConfig {
  brand: CmsBrandConfig;
  hero: CmsHeroConfig;
  about: CmsAboutConfig;
  skills: CmsSkillsConfig;
  experience: CmsExperienceConfig;
  projectsSection: CmsProjectsSectionConfig;
  services: CmsServicesConfig;
  certifications: CmsCertificationsConfig;
  githubSection: CmsGithubConfig;
  contactFooter: CmsContactFooterConfig;
}
