import { useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { useTranslation } from 'react-i18next';
import { useSiteContent } from '@/hooks/useSiteContent';
import { pickLocalized, pickLocalizedList } from '@/lib/defaultSiteContent';
import { absoluteUrl } from '@/lib/utils';

interface SEOProps {
  title?: string;
  description?: string;
  path?: string;
  image?: string;
  type?: 'website' | 'article' | 'profile';
  noIndex?: boolean;
}

function inferFaviconType(url: string): string | undefined {
  const clean = url.split('?')[0].toLowerCase();
  if (clean.endsWith('.png')) return 'image/png';
  if (clean.endsWith('.webp')) return 'image/webp';
  if (clean.endsWith('.svg')) return 'image/svg+xml';
  if (clean.endsWith('.gif')) return 'image/gif';
  if (clean.endsWith('.ico')) return 'image/x-icon';
  if (clean.endsWith('.jpg') || clean.endsWith('.jpeg')) return 'image/jpeg';
  return undefined;
}

export function SEO({
  title,
  description,
  path = '/',
  image,
  type = 'website',
  noIndex = false,
}: SEOProps) {
  const { i18n } = useTranslation();
  const { content } = useSiteContent();

  const faviconHref = content.brand.logoUrl?.trim() || '/logo.jpg';

  useEffect(() => {
    const mimeType = inferFaviconType(faviconHref);
    const existingIcons = Array.from(
      document.head.querySelectorAll<HTMLLinkElement>('link[rel*="icon"]'),
    );

    if (existingIcons.length === 0) {
      const link = document.createElement('link');
      link.id = 'app-favicon';
      link.rel = 'icon';
      link.href = faviconHref;
      if (mimeType) link.type = mimeType;
      document.head.appendChild(link);
      return;
    }

    existingIcons.forEach((link, idx) => {
      if (idx > 0 && link.getAttribute('rel') === 'icon') {
        link.remove();
        return;
      }
      link.href = faviconHref;
      if (mimeType) {
        link.type = mimeType;
      } else {
        link.removeAttribute('type');
      }
    });
  }, [faviconHref]);

  const baseTitle = pickLocalized(content.brand.seoTitle, i18n.language);
  const finalTitle = title ? `${title} | ${content.hero.fullName}` : baseTitle;
  const finalDescription = description ?? pickLocalized(content.brand.seoDescription, i18n.language);
  const url = absoluteUrl(path);
  const resolvedImage = image ?? content.brand.ogCoverUrl ?? '/images/og-cover.jpg';
  const imageUrl = resolvedImage.startsWith('http') ? resolvedImage : absoluteUrl(resolvedImage);
  const avatarUrl = content.hero.avatarUrl.startsWith('http')
    ? content.hero.avatarUrl
    : absoluteUrl(content.hero.avatarUrl);
  const roles = pickLocalizedList(content.hero.roles, i18n.language);

  const personSchema = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: content.hero.fullName,
    jobTitle: roles.join(', '),
    url: absoluteUrl('/'),
    image: avatarUrl,
    email: content.contactFooter.email,
    address: { '@type': 'PostalAddress', addressLocality: content.contactFooter.location },
    sameAs: [
      `https://github.com/${content.githubSection.username}`,
      content.contactFooter.linkedinUrl,
    ].filter(Boolean),
  };

  return (
    <Helmet>
      <html lang={i18n.language} />
      <title>{finalTitle}</title>
      <meta name="description" content={finalDescription} />
      <link rel="canonical" href={url} />
      {noIndex && <meta name="robots" content="noindex, nofollow" />}

      <meta property="og:type" content={type} />
      <meta property="og:title" content={finalTitle} />
      <meta property="og:description" content={finalDescription} />
      <meta property="og:url" content={url} />
      <meta property="og:image" content={imageUrl} />
      <meta property="og:locale" content={i18n.language === 'fr' ? 'fr_FR' : 'en_US'} />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={finalTitle} />
      <meta name="twitter:description" content={finalDescription} />
      <meta name="twitter:image" content={imageUrl} />

      <script type="application/ld+json">{JSON.stringify(personSchema)}</script>
    </Helmet>
  );
}
