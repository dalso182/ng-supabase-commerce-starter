import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';

export interface SeoData {
  /** Page title (the site name is appended automatically). */
  title?: string;
  description?: string;
  /** Absolute image URL for social cards. */
  image?: string;
  /** Canonical / og:url. Defaults to the current browser URL when omitted. */
  url?: string;
  /** og:type (default 'website'). */
  type?: string;
}

// Replace per project (or wire to ConfigService).
const SITE_NAME = 'Mi Aplicación';

/**
 * Sets `<title>` + meta tags (description, Open Graph, Twitter) and the canonical
 * link. Call `set()` from each routed page; works during prerender (SSG) so the
 * generated HTML is crawlable.
 */
@Injectable({ providedIn: 'root' })
export class SeoService {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly document = inject(DOCUMENT);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  set(data: SeoData): void {
    const fullTitle = data.title ? `${data.title} · ${SITE_NAME}` : SITE_NAME;
    this.title.setTitle(fullTitle);

    if (data.description) {
      this.meta.updateTag({ name: 'description', content: data.description });
    }

    this.og('og:title', fullTitle);
    this.og('og:site_name', SITE_NAME);
    this.og('og:type', data.type ?? 'website');
    if (data.description) this.og('og:description', data.description);
    if (data.image) this.og('og:image', data.image);

    const url = data.url ?? (this.isBrowser ? this.document.location.href : undefined);
    if (url) {
      this.og('og:url', url);
      this.setCanonical(url);
    }

    this.meta.updateTag({
      name: 'twitter:card',
      content: data.image ? 'summary_large_image' : 'summary',
    });
  }

  private og(property: string, content: string): void {
    this.meta.updateTag({ property, content });
  }

  private setCanonical(href: string): void {
    let link = this.document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = this.document.createElement('link');
      link.setAttribute('rel', 'canonical');
      this.document.head.appendChild(link);
    }
    link.setAttribute('href', href);
  }
}
