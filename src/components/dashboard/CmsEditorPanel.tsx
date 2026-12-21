import { useEffect, useState } from 'react';
import {
  FaAward,
  FaBriefcase,
  FaCheck,
  FaCode,
  FaEnvelope,
  FaPalette,
  FaPlus,
  FaTrash,
  FaUndo,
  FaUser,
  FaUserTie,
} from 'react-icons/fa';
import { ImageUploader } from '@/components/dashboard/ImageUploader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  useResetSiteContentMutation,
  useSaveSiteContentMutation,
  useSiteContent,
} from '@/hooks/useSiteContent';
import { getDefaultSiteContent } from '@/lib/defaultSiteContent';
import { iconMap } from '@/lib/icons';
import { cn } from '@/lib/utils';
import type {
  ExperienceType,
  LocalizedText,
  SiteContentConfig,
} from '@/types';

type CmsSectionTab =
  | 'brand'
  | 'hero'
  | 'about'
  | 'skillsServices'
  | 'experienceCerts'
  | 'contactFooter';

const CMS_TABS: Array<{ id: CmsSectionTab; label: string; icon: typeof FaPalette }> = [
  { id: 'brand', label: 'Identité & Logo', icon: FaPalette },
  { id: 'hero', label: 'Présentation (Hero)', icon: FaUser },
  { id: 'about', label: 'À propos & Stats', icon: FaUserTie },
  { id: 'skillsServices', label: 'Compétences & Services', icon: FaCode },
  { id: 'experienceCerts', label: 'Expériences & Certifs', icon: FaAward },
  { id: 'contactFooter', label: 'Contact, GitHub & Footer', icon: FaEnvelope },
];

const EXPERIENCE_TYPES: Array<{ value: ExperienceType; label: string }> = [
  { value: 'education', label: 'Formation' },
  { value: 'project', label: 'Projet' },
  { value: 'freelance', label: 'Freelance' },
  { value: 'internship', label: 'Stage' },
];

const AVAILABLE_ICONS = Object.keys(iconMap).sort();

function LocalizedInputs({
  label,
  value,
  onChange,
  multiline = false,
}: {
  label: string;
  value: LocalizedText;
  onChange: (next: LocalizedText) => void;
  multiline?: boolean;
}) {
  return (
    <div className="space-y-2">
      <label className="block text-xs font-medium text-text-muted">{label}</label>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div>
          <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-primary">
            FR
          </span>
          {multiline ? (
            <Textarea
              value={value.fr}
              onChange={(e) => onChange({ ...value, fr: e.target.value })}
              className="min-h-24"
            />
          ) : (
            <Input
              value={value.fr}
              onChange={(e) => onChange({ ...value, fr: e.target.value })}
            />
          )}
        </div>
        <div>
          <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-accent">
            EN
          </span>
          {multiline ? (
            <Textarea
              value={value.en}
              onChange={(e) => onChange({ ...value, en: e.target.value })}
              className="min-h-24"
            />
          ) : (
            <Input
              value={value.en}
              onChange={(e) => onChange({ ...value, en: e.target.value })}
            />
          )}
        </div>
      </div>
    </div>
  );
}

export function CmsEditorPanel() {
  const { content, hasCustomContent, updatedAt } = useSiteContent();
  const saveMutation = useSaveSiteContentMutation();
  const resetMutation = useResetSiteContentMutation();

  const [draft, setDraft] = useState<SiteContentConfig>(content);
  const [subTab, setSubTab] = useState<CmsSectionTab>('brand');
  const [isDirty, setIsDirty] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (!isDirty) {
      setDraft(content);
    }
  }, [content, isDirty]);

  function updateDraft(updater: (prev: SiteContentConfig) => SiteContentConfig) {
    setDraft((prev) => updater(prev));
    setIsDirty(true);
    setFeedback(null);
  }

  async function handleSave() {
    setFeedback(null);
    try {
      await saveMutation.mutateAsync(draft);
      setIsDirty(false);
      setFeedback({
        type: 'success',
        text: 'Tout le contenu du portfolio a été enregistré et publié sur le site public.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Erreur lors de la sauvegarde du contenu.',
      });
    }
  }

  async function handleResetAll() {
    setFeedback(null);
    try {
      await resetMutation.mutateAsync();
      setDraft(getDefaultSiteContent());
      setIsDirty(false);
      setFeedback({
        type: 'success',
        text: 'Le contenu du site a été réinitialisé aux valeurs par défaut.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Erreur lors de la réinitialisation.',
      });
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <Card className="border-primary/25">
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-1 flex flex-wrap items-center gap-2">
              <CardTitle>Éditeur complet du portfolio (CMS)</CardTitle>
              {isDirty ? (
                <Badge variant="warning">Modifications non enregistrées</Badge>
              ) : hasCustomContent ? (
                <Badge variant="success">Synchronisé avec Neon</Badge>
              ) : (
                <Badge variant="outline">Valeurs par défaut</Badge>
              )}
            </div>
            <CardDescription>
              Modifiez le nom du site, le logo, la photo de présentation, vos textes, compétences, expériences, services, certifications et coordonnées.
              {updatedAt && ` Dernière mise à jour : ${new Date(updatedAt).toLocaleString('fr-FR')}`}
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {hasCustomContent && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={resetMutation.isPending || saveMutation.isPending}
                onClick={() => void handleResetAll()}
              >
                <FaUndo className="h-3.5 w-3.5" aria-hidden="true" />
                Réinitialiser
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              disabled={saveMutation.isPending}
              onClick={() => void handleSave()}
            >
              <FaCheck className="h-3.5 w-3.5" aria-hidden="true" />
              {saveMutation.isPending ? 'Publication…' : 'Enregistrer & Publier'}
            </Button>
          </div>
        </CardHeader>

        {feedback && (
          <CardContent className="pt-0">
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
          </CardContent>
        )}
      </Card>

      {/* Section Sub-navigation */}
      <div className="flex flex-wrap gap-2">
        {CMS_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={cn(
                'inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all',
                active
                  ? 'border-primary bg-primary text-white shadow-glow'
                  : 'border-border bg-surface text-text-muted hover:border-primary/40 hover:text-text',
              )}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* 1. BRAND & LOGO & SEO */}
      {subTab === 'brand' && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Nom du site & Logo</CardTitle>
              <CardDescription>
                Affiché dans la barre de navigation, le pied de page et l’onglet du navigateur.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-text-muted">
                    Nom principal (Navbar)
                  </label>
                  <Input
                    value={draft.brand.brandPrefix}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        brand: { ...p.brand, brandPrefix: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-text-muted">
                    Suffixe (Navbar)
                  </label>
                  <Input
                    value={draft.brand.brandSuffix}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        brand: { ...p.brand, brandSuffix: e.target.value },
                      }))
                    }
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-text-muted">
                    Préfixe Footer
                  </label>
                  <Input
                    value={draft.brand.footerBrandPrefix}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        brand: { ...p.brand, footerBrandPrefix: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-text-muted">
                    Nom Footer
                  </label>
                  <Input
                    value={draft.brand.footerBrandSuffix}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        brand: { ...p.brand, footerBrandSuffix: e.target.value },
                      }))
                    }
                  />
                </div>
              </div>

              <ImageUploader
                label="Logo du site (Navbar, Footer & Favicon)"
                value={draft.brand.logoUrl}
                onChange={(url) =>
                  updateDraft((p) => ({
                    ...p,
                    brand: { ...p.brand, logoUrl: url },
                  }))
                }
                folder="logos"
                placeholder="/logo.jpg"
              />

              <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-text">
                <input
                  type="checkbox"
                  checked={draft.brand.showLogoInNav}
                  onChange={(e) =>
                    updateDraft((p) => ({
                      ...p,
                      brand: { ...p.brand, showLogoInNav: e.target.checked },
                    }))
                  }
                  className="h-4 w-4 rounded border-border accent-primary"
                />
                Afficher l’image du logo à côté du nom du site
              </label>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>SEO & Partage social (Open Graph)</CardTitle>
              <CardDescription>
                Métadonnées affichées sur Google, LinkedIn, WhatsApp et X.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <LocalizedInputs
                label="Titre SEO du site"
                value={draft.brand.seoTitle}
                onChange={(seoTitle) =>
                  updateDraft((p) => ({ ...p, brand: { ...p.brand, seoTitle } }))
                }
              />
              <LocalizedInputs
                label="Description SEO"
                value={draft.brand.seoDescription}
                onChange={(seoDescription) =>
                  updateDraft((p) => ({ ...p, brand: { ...p.brand, seoDescription } }))
                }
                multiline
              />
              <ImageUploader
                label="Image de partage social (OG Cover)"
                value={draft.brand.ogCoverUrl}
                onChange={(ogCoverUrl) =>
                  updateDraft((p) => ({ ...p, brand: { ...p.brand, ogCoverUrl } }))
                }
                folder="logos"
                placeholder="/images/og-cover.jpg"
              />
            </CardContent>
          </Card>
        </div>
      )}

      {/* 2. HERO / PRESENTATION */}
      {subTab === 'hero' && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Photo de présentation & CV</CardTitle>
              <CardDescription>
                Téléversez votre photo de portrait affichée en haut du site public et votre CV PDF.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <ImageUploader
                label="Photo de présentation (Section Hero)"
                value={draft.hero.avatarUrl}
                onChange={(avatarUrl) =>
                  updateDraft((p) => ({ ...p, hero: { ...p.hero, avatarUrl } }))
                }
                folder="avatars"
                placeholder="/images/avatar.jpg"
                helperText="Formats supportés : JPG, PNG, WebP. L'image s'affiche directement sur la page d'accueil."
              />

              <ImageUploader
                label="Fichier CV (PDF ou lien)"
                value={draft.hero.cvUrl}
                onChange={(cvUrl) =>
                  updateDraft((p) => ({ ...p, hero: { ...p.hero, cvUrl } }))
                }
                folder="cv"
                accept="application/pdf"
                placeholder="/cv/Arnaud-AFEDIKOU-CV.pdf"
                isDocument
              />

              <div>
                <label className="mb-1.5 block text-xs font-medium text-text-muted">
                  Nom complet affiché
                </label>
                <Input
                  value={draft.hero.fullName}
                  onChange={(e) =>
                    updateDraft((p) => ({
                      ...p,
                      hero: { ...p.hero, fullName: e.target.value },
                    }))
                  }
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Textes de présentation</CardTitle>
              <CardDescription>
                Accroche, titres animés, bio courte et libellés des boutons d’action.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <LocalizedInputs
                label="Phrase d’accroche"
                value={draft.hero.greeting}
                onChange={(greeting) =>
                  updateDraft((p) => ({ ...p, hero: { ...p.hero, greeting } }))
                }
              />

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-text-muted">
                    Rôles animés (FR — 1 par ligne)
                  </label>
                  <Textarea
                    value={draft.hero.roles.fr.join('\n')}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        hero: {
                          ...p.hero,
                          roles: {
                            ...p.hero.roles,
                            fr: e.target.value.split('\n'),
                          },
                        },
                      }))
                    }
                    className="min-h-24"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-text-muted">
                    Rôles animés (EN — 1 par ligne)
                  </label>
                  <Textarea
                    value={draft.hero.roles.en.join('\n')}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        hero: {
                          ...p.hero,
                          roles: {
                            ...p.hero.roles,
                            en: e.target.value.split('\n'),
                          },
                        },
                      }))
                    }
                    className="min-h-24"
                  />
                </div>
              </div>

              <LocalizedInputs
                label="Description principale"
                value={draft.hero.description}
                onChange={(description) =>
                  updateDraft((p) => ({ ...p, hero: { ...p.hero, description } }))
                }
                multiline
              />

              <LocalizedInputs
                label="Bouton projets"
                value={draft.hero.ctaProjects}
                onChange={(ctaProjects) =>
                  updateDraft((p) => ({ ...p, hero: { ...p.hero, ctaProjects } }))
                }
              />

              <LocalizedInputs
                label="Bouton CV"
                value={draft.hero.ctaCv}
                onChange={(ctaCv) =>
                  updateDraft((p) => ({ ...p, hero: { ...p.hero, ctaCv } }))
                }
              />
            </CardContent>
          </Card>
        </div>
      )}

      {/* 3. ABOUT & STATS */}
      {subTab === 'about' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Section « À propos »</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <LocalizedInputs
                label="Titre de section"
                value={draft.about.title}
                onChange={(title) =>
                  updateDraft((p) => ({ ...p, about: { ...p.about, title } }))
                }
              />
              <LocalizedInputs
                label="Sous-titre"
                value={draft.about.subtitle}
                onChange={(subtitle) =>
                  updateDraft((p) => ({ ...p, about: { ...p.about, subtitle } }))
                }
              />

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-text-muted">
                    Paragraphes (FR — séparés par une ligne vide)
                  </label>
                  <Textarea
                    value={draft.about.paragraphs.fr.join('\n\n')}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        about: {
                          ...p.about,
                          paragraphs: {
                            ...p.about.paragraphs,
                            fr: e.target.value.split(/\n\s*\n/),
                          },
                        },
                      }))
                    }
                    className="min-h-44"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-text-muted">
                    Paragraphes (EN — séparés par une ligne vide)
                  </label>
                  <Textarea
                    value={draft.about.paragraphs.en.join('\n\n')}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        about: {
                          ...p.about,
                          paragraphs: {
                            ...p.about.paragraphs,
                            en: e.target.value.split(/\n\s*\n/),
                          },
                        },
                      }))
                    }
                    className="min-h-44"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-text-muted">
                    Soft skills FR (séparés par des virgules)
                  </label>
                  <Input
                    value={draft.about.softSkills.fr.join(', ')}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        about: {
                          ...p.about,
                          softSkills: {
                            ...p.about.softSkills,
                            fr: e.target.value
                              .split(',')
                              .map((s) => s.trim())
                              .filter(Boolean),
                          },
                        },
                      }))
                    }
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-text-muted">
                    Soft skills EN (séparés par des virgules)
                  </label>
                  <Input
                    value={draft.about.softSkills.en.join(', ')}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        about: {
                          ...p.about,
                          softSkills: {
                            ...p.about.softSkills,
                            en: e.target.value
                              .split(',')
                              .map((s) => s.trim())
                              .filter(Boolean),
                          },
                        },
                      }))
                    }
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Statistiques chiffrées</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {draft.about.stats.map((stat, idx) => (
                  <div
                    key={stat.id}
                    className="space-y-3 rounded-xl border border-border bg-background p-4"
                  >
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="mb-1 block text-xs text-text-muted">Valeur</label>
                        <Input
                          type="number"
                          value={stat.value}
                          onChange={(e) =>
                            updateDraft((p) => {
                              const next = [...p.about.stats];
                              next[idx] = { ...stat, value: Number(e.target.value) || 0 };
                              return { ...p, about: { ...p.about, stats: next } };
                            })
                          }
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs text-text-muted">Suffixe (+, %)</label>
                        <Input
                          value={stat.suffix}
                          onChange={(e) =>
                            updateDraft((p) => {
                              const next = [...p.about.stats];
                              next[idx] = { ...stat, suffix: e.target.value };
                              return { ...p, about: { ...p.about, stats: next } };
                            })
                          }
                        />
                      </div>
                    </div>
                    <LocalizedInputs
                      label="Libellé"
                      value={stat.label}
                      onChange={(label) =>
                        updateDraft((p) => {
                          const next = [...p.about.stats];
                          next[idx] = { ...stat, label };
                          return { ...p, about: { ...p.about, stats: next } };
                        })
                      }
                    />
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Langues parlées</CardTitle>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    updateDraft((p) => ({
                      ...p,
                      about: {
                        ...p.about,
                        languages: [...p.about.languages, { name: 'Nouvelle langue', level: 80 }],
                      },
                    }))
                  }
                >
                  <FaPlus className="h-3 w-3" aria-hidden="true" />
                  Ajouter
                </Button>
              </CardHeader>
              <CardContent className="space-y-3">
                {draft.about.languages.map((lang, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-3 rounded-xl border border-border bg-background p-3"
                  >
                    <Input
                      value={lang.name}
                      onChange={(e) =>
                        updateDraft((p) => {
                          const next = [...p.about.languages];
                          next[idx] = { ...lang, name: e.target.value };
                          return { ...p, about: { ...p.about, languages: next } };
                        })
                      }
                      placeholder="Langue"
                    />
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      value={lang.level}
                      onChange={(e) =>
                        updateDraft((p) => {
                          const next = [...p.about.languages];
                          next[idx] = {
                            ...lang,
                            level: Math.max(0, Math.min(100, Number(e.target.value) || 0)),
                          };
                          return { ...p, about: { ...p.about, languages: next } };
                        })
                      }
                      className="w-24"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        updateDraft((p) => ({
                          ...p,
                          about: {
                            ...p.about,
                            languages: p.about.languages.filter((_, i) => i !== idx),
                          },
                        }))
                      }
                      className="text-red-400"
                    >
                      <FaTrash className="h-3 w-3" aria-hidden="true" />
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* 4. SKILLS & SERVICES */}
      {subTab === 'skillsServices' && (
        <div className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-4">
              <div>
                <CardTitle>Compétences techniques</CardTitle>
                <CardDescription>Modifiez les catégories et compétences affichées.</CardDescription>
              </div>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() =>
                  updateDraft((p) => ({
                    ...p,
                    skills: {
                      ...p.skills,
                      categories: [
                        ...p.skills.categories,
                        {
                          id: `cat-${Date.now()}`,
                          icon: 'code',
                          title: { fr: 'Nouvelle catégorie', en: 'New category' },
                          skills: [{ name: 'Nouveau', icon: 'code' }],
                        },
                      ],
                    },
                  }))
                }
              >
                <FaPlus className="h-3 w-3" aria-hidden="true" />
                Catégorie
              </Button>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <LocalizedInputs
                  label="Titre section Compétences"
                  value={draft.skills.title}
                  onChange={(title) =>
                    updateDraft((p) => ({ ...p, skills: { ...p.skills, title } }))
                  }
                />
                <LocalizedInputs
                  label="Sous-titre section Compétences"
                  value={draft.skills.subtitle}
                  onChange={(subtitle) =>
                    updateDraft((p) => ({ ...p, skills: { ...p.skills, subtitle } }))
                  }
                />
              </div>

              <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                {draft.skills.categories.map((cat, catIdx) => (
                  <div
                    key={cat.id}
                    className="space-y-3 rounded-xl border border-border bg-background p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <select
                        value={cat.icon}
                        onChange={(e) =>
                          updateDraft((p) => {
                            const next = [...p.skills.categories];
                            next[catIdx] = { ...cat, icon: e.target.value };
                            return { ...p, skills: { ...p.skills, categories: next } };
                          })
                        }
                        className="h-9 rounded-lg border border-border bg-surface px-2.5 text-xs text-text"
                      >
                        {AVAILABLE_ICONS.map((icon) => (
                          <option key={icon} value={icon}>
                            Icône : {icon}
                          </option>
                        ))}
                      </select>

                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="text-red-400"
                        onClick={() =>
                          updateDraft((p) => ({
                            ...p,
                            skills: {
                              ...p.skills,
                              categories: p.skills.categories.filter((_, i) => i !== catIdx),
                            },
                          }))
                        }
                      >
                        <FaTrash className="h-3 w-3" aria-hidden="true" />
                      </Button>
                    </div>

                    <LocalizedInputs
                      label="Nom de la catégorie"
                      value={cat.title}
                      onChange={(title) =>
                        updateDraft((p) => {
                          const next = [...p.skills.categories];
                          next[catIdx] = { ...cat, title };
                          return { ...p, skills: { ...p.skills, categories: next } };
                        })
                      }
                    />

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-text-muted">Compétences</span>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            updateDraft((p) => {
                              const next = [...p.skills.categories];
                              next[catIdx] = {
                                ...cat,
                                skills: [...cat.skills, { name: 'Outil', icon: 'code' }],
                              };
                              return { ...p, skills: { ...p.skills, categories: next } };
                            })
                          }
                        >
                          <FaPlus className="h-3 w-3" aria-hidden="true" />
                          Ajouter
                        </Button>
                      </div>

                      {cat.skills.map((skill, sIdx) => (
                        <div key={sIdx} className="flex items-center gap-2">
                          <Input
                            value={skill.name}
                            onChange={(e) =>
                              updateDraft((p) => {
                                const next = [...p.skills.categories];
                                const nextSkills = [...cat.skills];
                                nextSkills[sIdx] = { ...skill, name: e.target.value };
                                next[catIdx] = { ...cat, skills: nextSkills };
                                return { ...p, skills: { ...p.skills, categories: next } };
                              })
                            }
                            className="h-9 text-xs"
                          />
                          <select
                            value={skill.icon}
                            onChange={(e) =>
                              updateDraft((p) => {
                                const next = [...p.skills.categories];
                                const nextSkills = [...cat.skills];
                                nextSkills[sIdx] = { ...skill, icon: e.target.value };
                                next[catIdx] = { ...cat, skills: nextSkills };
                                return { ...p, skills: { ...p.skills, categories: next } };
                              })
                            }
                            className="h-9 rounded-lg border border-border bg-surface px-2 text-xs text-text"
                          >
                            {AVAILABLE_ICONS.map((icon) => (
                              <option key={icon} value={icon}>
                                {icon}
                              </option>
                            ))}
                          </select>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-9 px-2.5 text-red-400"
                            onClick={() =>
                              updateDraft((p) => {
                                const next = [...p.skills.categories];
                                next[catIdx] = {
                                  ...cat,
                                  skills: cat.skills.filter((_, i) => i !== sIdx),
                                };
                                return { ...p, skills: { ...p.skills, categories: next } };
                              })
                            }
                          >
                            <FaTrash className="h-3 w-3" aria-hidden="true" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-4">
              <div>
                <CardTitle>Services proposés</CardTitle>
                <CardDescription>Cartes de la section Services.</CardDescription>
              </div>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() =>
                  updateDraft((p) => ({
                    ...p,
                    services: {
                      ...p.services,
                      items: [
                        ...p.services.items,
                        {
                          id: `svc-${Date.now()}`,
                          icon: 'globe',
                          title: { fr: 'Nouveau service', en: 'New service' },
                          description: { fr: 'Description…', en: 'Description…' },
                        },
                      ],
                    },
                  }))
                }
              >
                <FaPlus className="h-3 w-3" aria-hidden="true" />
                Service
              </Button>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <LocalizedInputs
                  label="Titre section Services"
                  value={draft.services.title}
                  onChange={(title) =>
                    updateDraft((p) => ({ ...p, services: { ...p.services, title } }))
                  }
                />
                <LocalizedInputs
                  label="Sous-titre section Services"
                  value={draft.services.subtitle}
                  onChange={(subtitle) =>
                    updateDraft((p) => ({ ...p, services: { ...p.services, subtitle } }))
                  }
                />
              </div>

              <LocalizedInputs
                label="Bouton d’appel à l’action (Services)"
                value={draft.services.cta}
                onChange={(cta) =>
                  updateDraft((p) => ({ ...p, services: { ...p.services, cta } }))
                }
              />

              <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                {draft.services.items.map((svc, idx) => (
                  <div
                    key={svc.id}
                    className="space-y-3 rounded-xl border border-border bg-background p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <select
                        value={svc.icon}
                        onChange={(e) =>
                          updateDraft((p) => {
                            const next = [...p.services.items];
                            next[idx] = { ...svc, icon: e.target.value };
                            return { ...p, services: { ...p.services, items: next } };
                          })
                        }
                        className="h-9 rounded-lg border border-border bg-surface px-2.5 text-xs text-text"
                      >
                        {AVAILABLE_ICONS.map((icon) => (
                          <option key={icon} value={icon}>
                            Icône : {icon}
                          </option>
                        ))}
                      </select>

                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="text-red-400"
                        onClick={() =>
                          updateDraft((p) => ({
                            ...p,
                            services: {
                              ...p.services,
                              items: p.services.items.filter((_, i) => i !== idx),
                            },
                          }))
                        }
                      >
                        <FaTrash className="h-3 w-3" aria-hidden="true" />
                      </Button>
                    </div>

                    <LocalizedInputs
                      label="Titre du service"
                      value={svc.title}
                      onChange={(title) =>
                        updateDraft((p) => {
                          const next = [...p.services.items];
                          next[idx] = { ...svc, title };
                          return { ...p, services: { ...p.services, items: next } };
                        })
                      }
                    />
                    <LocalizedInputs
                      label="Description"
                      value={svc.description}
                      onChange={(description) =>
                        updateDraft((p) => {
                          const next = [...p.services.items];
                          next[idx] = { ...svc, description };
                          return { ...p, services: { ...p.services, items: next } };
                        })
                      }
                      multiline
                    />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* 5. EXPERIENCES & CERTIFICATIONS */}
      {subTab === 'experienceCerts' && (
        <div className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-4">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <FaBriefcase className="h-4 w-4 text-primary" aria-hidden="true" />
                  Expériences & Parcours
                </CardTitle>
                <CardDescription>Ajoutez ou modifiez vos formations, stages et projets.</CardDescription>
              </div>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() =>
                  updateDraft((p) => ({
                    ...p,
                    experience: {
                      ...p.experience,
                      items: [
                        {
                          id: `exp-${Date.now()}`,
                          type: 'project',
                          title: { fr: 'Nouvelle expérience', en: 'New experience' },
                          organization: { fr: 'Entreprise / Projet', en: 'Company / Project' },
                          period: { fr: '2026', en: '2026' },
                          description: { fr: 'Description…', en: 'Description…' },
                          tags: [],
                        },
                        ...p.experience.items,
                      ],
                    },
                  }))
                }
              >
                <FaPlus className="h-3 w-3" aria-hidden="true" />
                Ajouter une étape
              </Button>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <LocalizedInputs
                  label="Titre section Expériences"
                  value={draft.experience.title}
                  onChange={(title) =>
                    updateDraft((p) => ({ ...p, experience: { ...p.experience, title } }))
                  }
                />
                <LocalizedInputs
                  label="Sous-titre section Expériences"
                  value={draft.experience.subtitle}
                  onChange={(subtitle) =>
                    updateDraft((p) => ({ ...p, experience: { ...p.experience, subtitle } }))
                  }
                />
              </div>

              <div className="space-y-4">
                {draft.experience.items.map((item, idx) => (
                  <div
                    key={item.id}
                    className="space-y-3 rounded-xl border border-border bg-background p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <select
                        value={item.type}
                        onChange={(e) =>
                          updateDraft((p) => {
                            const next = [...p.experience.items];
                            next[idx] = { ...item, type: e.target.value as ExperienceType };
                            return { ...p, experience: { ...p.experience, items: next } };
                          })
                        }
                        className="h-9 rounded-lg border border-border bg-surface px-3 text-xs font-medium text-text"
                      >
                        {EXPERIENCE_TYPES.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>

                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="text-red-400"
                        onClick={() =>
                          updateDraft((p) => ({
                            ...p,
                            experience: {
                              ...p.experience,
                              items: p.experience.items.filter((_, i) => i !== idx),
                            },
                          }))
                        }
                      >
                        <FaTrash className="h-3 w-3" aria-hidden="true" />
                        Supprimer
                      </Button>
                    </div>

                    <LocalizedInputs
                      label="Titre / Poste"
                      value={item.title}
                      onChange={(title) =>
                        updateDraft((p) => {
                          const next = [...p.experience.items];
                          next[idx] = { ...item, title };
                          return { ...p, experience: { ...p.experience, items: next } };
                        })
                      }
                    />
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      <LocalizedInputs
                        label="Organisation / École"
                        value={item.organization}
                        onChange={(organization) =>
                          updateDraft((p) => {
                            const next = [...p.experience.items];
                            next[idx] = { ...item, organization };
                            return { ...p, experience: { ...p.experience, items: next } };
                          })
                        }
                      />
                      <LocalizedInputs
                        label="Période"
                        value={item.period}
                        onChange={(period) =>
                          updateDraft((p) => {
                            const next = [...p.experience.items];
                            next[idx] = { ...item, period };
                            return { ...p, experience: { ...p.experience, items: next } };
                          })
                        }
                      />
                    </div>
                    <LocalizedInputs
                      label="Description"
                      value={item.description}
                      onChange={(description) =>
                        updateDraft((p) => {
                          const next = [...p.experience.items];
                          next[idx] = { ...item, description };
                          return { ...p, experience: { ...p.experience, items: next } };
                        })
                      }
                      multiline
                    />
                    <div>
                      <label className="mb-1 block text-xs text-text-muted">
                        Tags (séparés par des virgules)
                      </label>
                      <Input
                        value={item.tags.join(', ')}
                        onChange={(e) =>
                          updateDraft((p) => {
                            const next = [...p.experience.items];
                            next[idx] = {
                              ...item,
                              tags: e.target.value
                                .split(',')
                                .map((t) => t.trim())
                                .filter(Boolean),
                            };
                            return { ...p, experience: { ...p.experience, items: next } };
                          })
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-4">
              <div>
                <CardTitle>Certifications & Attestations</CardTitle>
                <CardDescription>Ajoutez vos certificats avec image ou lien officiel.</CardDescription>
              </div>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() =>
                  updateDraft((p) => ({
                    ...p,
                    certifications: {
                      ...p.certifications,
                      items: [
                        ...p.certifications.items,
                        {
                          id: `cert-${Date.now()}`,
                          title: 'Nouvelle certification',
                          issuer: 'Organisme',
                          date: '2026-01',
                          url: '',
                          image: '',
                        },
                      ],
                    },
                  }))
                }
              >
                <FaPlus className="h-3 w-3" aria-hidden="true" />
                Certification
              </Button>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <LocalizedInputs
                  label="Titre section Certifications"
                  value={draft.certifications.title}
                  onChange={(title) =>
                    updateDraft((p) => ({ ...p, certifications: { ...p.certifications, title } }))
                  }
                />
                <LocalizedInputs
                  label="Sous-titre section Certifications"
                  value={draft.certifications.subtitle}
                  onChange={(subtitle) =>
                    updateDraft((p) => ({ ...p, certifications: { ...p.certifications, subtitle } }))
                  }
                />
              </div>

              <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                {draft.certifications.items.map((cert, idx) => (
                  <div
                    key={cert.id}
                    className="space-y-3 rounded-xl border border-border bg-background p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-primary">
                        Certification #{idx + 1}
                      </span>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="text-red-400"
                        onClick={() =>
                          updateDraft((p) => ({
                            ...p,
                            certifications: {
                              ...p.certifications,
                              items: p.certifications.items.filter((_, i) => i !== idx),
                            },
                          }))
                        }
                      >
                        <FaTrash className="h-3 w-3" aria-hidden="true" />
                      </Button>
                    </div>

                    <Input
                      value={cert.title}
                      onChange={(e) =>
                        updateDraft((p) => {
                          const next = [...p.certifications.items];
                          next[idx] = { ...cert, title: e.target.value };
                          return { ...p, certifications: { ...p.certifications, items: next } };
                        })
                      }
                      placeholder="Intitulé de la certification"
                    />

                    <div className="grid grid-cols-2 gap-3">
                      <Input
                        value={cert.issuer}
                        onChange={(e) =>
                          updateDraft((p) => {
                            const next = [...p.certifications.items];
                            next[idx] = { ...cert, issuer: e.target.value };
                            return { ...p, certifications: { ...p.certifications, items: next } };
                          })
                        }
                        placeholder="Organisme (ex: PIX)"
                      />
                      <Input
                        value={cert.date}
                        onChange={(e) =>
                          updateDraft((p) => {
                            const next = [...p.certifications.items];
                            next[idx] = { ...cert, date: e.target.value };
                            return { ...p, certifications: { ...p.certifications, items: next } };
                          })
                        }
                        placeholder="YYYY-MM (ex: 2026-01)"
                      />
                    </div>

                    <Input
                      value={cert.url ?? ''}
                      onChange={(e) =>
                        updateDraft((p) => {
                          const next = [...p.certifications.items];
                          next[idx] = { ...cert, url: e.target.value };
                          return { ...p, certifications: { ...p.certifications, items: next } };
                        })
                      }
                      placeholder="URL de vérification (optionnel)"
                    />

                    <ImageUploader
                      label="Image / Visuel de la certification (optionnel)"
                      value={cert.image ?? ''}
                      onChange={(image) =>
                        updateDraft((p) => {
                          const next = [...p.certifications.items];
                          next[idx] = { ...cert, image };
                          return { ...p, certifications: { ...p.certifications, items: next } };
                        })
                      }
                      folder="certifications"
                    />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* 6. CONTACT, GITHUB & FOOTER */}
      {subTab === 'contactFooter' && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Coordonnées & GitHub</CardTitle>
              <CardDescription>
                Informations de contact, liens directs et profil GitHub utilisé pour synchroniser vos dépôts.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-text-muted">
                  Nom d’utilisateur GitHub
                </label>
                <Input
                  value={draft.githubSection.username}
                  onChange={(e) =>
                    updateDraft((p) => ({
                      ...p,
                      githubSection: { ...p.githubSection, username: e.target.value },
                    }))
                  }
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-text-muted">Email</label>
                  <Input
                    type="email"
                    value={draft.contactFooter.email}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        contactFooter: { ...p.contactFooter, email: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-text-muted">Téléphone</label>
                  <Input
                    value={draft.contactFooter.phone}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        contactFooter: { ...p.contactFooter, phone: e.target.value },
                      }))
                    }
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-text-muted">Lien WhatsApp</label>
                  <Input
                    value={draft.contactFooter.whatsapp}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        contactFooter: { ...p.contactFooter, whatsapp: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-text-muted">Localisation</label>
                  <Input
                    value={draft.contactFooter.location}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        contactFooter: { ...p.contactFooter, location: e.target.value },
                      }))
                    }
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-text-muted">URL LinkedIn</label>
                <Input
                  value={draft.contactFooter.linkedinUrl}
                  onChange={(e) =>
                    updateDraft((p) => ({
                      ...p,
                      contactFooter: { ...p.contactFooter, linkedinUrl: e.target.value },
                    }))
                  }
                />
              </div>

              <div className="space-y-2.5 pt-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-text-muted">Boutons réseaux sociaux</span>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() =>
                      updateDraft((p) => ({
                        ...p,
                        contactFooter: {
                          ...p.contactFooter,
                          socialLinks: [
                            ...p.contactFooter.socialLinks,
                            { id: `social-${Date.now()}`, label: 'Lien', url: 'https://', icon: 'globe' },
                          ],
                        },
                      }))
                    }
                  >
                    <FaPlus className="h-3 w-3" aria-hidden="true" />
                    Ajouter
                  </Button>
                </div>

                {draft.contactFooter.socialLinks.map((link, idx) => (
                  <div key={link.id} className="grid grid-cols-[1fr_1.4fr_auto_auto] gap-2">
                    <Input
                      value={link.label}
                      onChange={(e) =>
                        updateDraft((p) => {
                          const next = [...p.contactFooter.socialLinks];
                          next[idx] = { ...link, label: e.target.value };
                          return { ...p, contactFooter: { ...p.contactFooter, socialLinks: next } };
                        })
                      }
                      placeholder="Nom"
                      className="h-9 text-xs"
                    />
                    <Input
                      value={link.url}
                      onChange={(e) =>
                        updateDraft((p) => {
                          const next = [...p.contactFooter.socialLinks];
                          next[idx] = { ...link, url: e.target.value };
                          return { ...p, contactFooter: { ...p.contactFooter, socialLinks: next } };
                        })
                      }
                      placeholder="URL"
                      className="h-9 text-xs"
                    />
                    <select
                      value={link.icon}
                      onChange={(e) =>
                        updateDraft((p) => {
                          const next = [...p.contactFooter.socialLinks];
                          next[idx] = { ...link, icon: e.target.value };
                          return { ...p, contactFooter: { ...p.contactFooter, socialLinks: next } };
                        })
                      }
                      className="h-9 rounded-lg border border-border bg-surface px-2 text-xs text-text"
                    >
                      {AVAILABLE_ICONS.map((icon) => (
                        <option key={icon} value={icon}>
                          {icon}
                        </option>
                      ))}
                    </select>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-9 px-2.5 text-red-400"
                      onClick={() =>
                        updateDraft((p) => ({
                          ...p,
                          contactFooter: {
                            ...p.contactFooter,
                            socialLinks: p.contactFooter.socialLinks.filter((_, i) => i !== idx),
                          },
                        }))
                      }
                    >
                      <FaTrash className="h-3 w-3" aria-hidden="true" />
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>En-têtes des sections & Pied de page</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <LocalizedInputs
                label="Titre section Projets"
                value={draft.projectsSection.title}
                onChange={(title) =>
                  updateDraft((p) => ({
                    ...p,
                    projectsSection: { ...p.projectsSection, title },
                  }))
                }
              />
              <LocalizedInputs
                label="Sous-titre section Projets"
                value={draft.projectsSection.subtitle}
                onChange={(subtitle) =>
                  updateDraft((p) => ({
                    ...p,
                    projectsSection: { ...p.projectsSection, subtitle },
                  }))
                }
              />
              <LocalizedInputs
                label="Titre section GitHub"
                value={draft.githubSection.title}
                onChange={(title) =>
                  updateDraft((p) => ({ ...p, githubSection: { ...p.githubSection, title } }))
                }
              />
              <LocalizedInputs
                label="Titre section Contact"
                value={draft.contactFooter.title}
                onChange={(title) =>
                  updateDraft((p) => ({ ...p, contactFooter: { ...p.contactFooter, title } }))
                }
              />
              <LocalizedInputs
                label="Sous-titre section Contact"
                value={draft.contactFooter.subtitle}
                onChange={(subtitle) =>
                  updateDraft((p) => ({ ...p, contactFooter: { ...p.contactFooter, subtitle } }))
                }
              />
              <LocalizedInputs
                label="Slogan du Footer"
                value={draft.contactFooter.footerTagline}
                onChange={(footerTagline) =>
                  updateDraft((p) => ({
                    ...p,
                    contactFooter: { ...p.contactFooter, footerTagline },
                  }))
                }
              />
              <LocalizedInputs
                label="Mention droits réservés (Footer)"
                value={draft.contactFooter.footerRights}
                onChange={(footerRights) =>
                  updateDraft((p) => ({
                    ...p,
                    contactFooter: { ...p.contactFooter, footerRights },
                  }))
                }
              />
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
