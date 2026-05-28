import { Injectable, inject } from '@angular/core';

import { environment } from '../../../environments/environment';
import { SupabaseService } from '../supabase/supabase.service';

export interface BrowsedDir {
  readonly name: string;
  readonly path: string;
}

export interface BrowsedFile {
  readonly name: string;
  readonly path: string;
  readonly url: string;
  readonly size: number;
  readonly mtime: number;
}

export interface MediaListing {
  readonly path: string;
  readonly parent: string | null;
  readonly dirs: readonly BrowsedDir[];
  readonly files: readonly BrowsedFile[];
}

/**
 * Client for the PHP media endpoints (server/list.php, upload.php,
 * create-folder.php). Sends the admin's Supabase token in `X-Supabase-Token` so
 * the endpoints can gate on `app_metadata.role === 'admin'`. Reads the endpoint
 * URL from `environment.media.endpoint` (root-relative so the dev proxy + the
 * deployed site both work). Admin-only — only the lazy admin chunk uses it.
 */
@Injectable({ providedIn: 'root' })
export class MediaBrowserService {
  private readonly supabase = inject(SupabaseService);
  private readonly endpoint = environment.media.endpoint;

  private async authHeaders(): Promise<Record<string, string>> {
    const { data } = await this.supabase.client.auth.getSession();
    const token = data.session?.access_token;
    return token ? { 'X-Supabase-Token': token } : {};
  }

  private authError(status: number): string | null {
    return status === 401 || status === 403 ? 'Sesión expirada o sin permisos.' : null;
  }

  /** Origin (scheme + host) serving the media tree, derived from the endpoint. */
  readonly origin = (() => {
    if (!this.endpoint) return '';
    try {
      return new URL(this.endpoint).origin;
    } catch {
      return '';
    }
  })();

  isEnabled(): boolean {
    return this.endpoint.length > 0;
  }

  async list(path = ''): Promise<MediaListing> {
    this.assertEnabled();
    const qs = path ? `?path=${encodeURIComponent(path)}` : '';
    const res = await fetch(`${this.endpoint}${qs}`, {
      method: 'GET',
      headers: { Accept: 'application/json', ...(await this.authHeaders()) },
      cache: 'no-store',
    });
    if (!res.ok) {
      throw new Error(
        this.authError(res.status) ??
          `Listado falló (${res.status}). Verifica que los PHP estén instalados.`,
      );
    }
    const data = (await res.json()) as MediaListing;
    // Reduce absolute URLs to root-relative so picked files ride the dev proxy
    // on localhost and stay same-origin in production.
    return { ...data, files: data.files.map((f) => ({ ...f, url: this.toRelativeUrl(f.url) })) };
  }

  async upload(path: string, file: File): Promise<BrowsedFile> {
    this.assertEnabled();
    const endpoint = this.endpoint.replace(/list\.php(\?.*)?$/, 'upload.php');
    const body = new FormData();
    body.append('file', file);
    body.append('path', path);
    const res = await fetch(endpoint, {
      method: 'POST',
      body,
      cache: 'no-store',
      headers: await this.authHeaders(),
    });
    if (!res.ok) {
      const code = await this.errorCode(res);
      throw new Error(this.authError(res.status) ?? `Subida falló (${res.status}${code}).`);
    }
    const f = (await res.json()) as BrowsedFile;
    return { ...f, url: this.toRelativeUrl(f.url) };
  }

  async createFolder(path: string, name: string): Promise<BrowsedDir> {
    this.assertEnabled();
    const endpoint = this.endpoint.replace(/list\.php(\?.*)?$/, 'create-folder.php');
    const body = new FormData();
    body.append('path', path);
    body.append('name', name);
    const res = await fetch(endpoint, {
      method: 'POST',
      body,
      cache: 'no-store',
      headers: await this.authHeaders(),
    });
    if (!res.ok) {
      const code = await this.errorCode(res);
      throw new Error(this.authError(res.status) ?? `Crear carpeta falló (${res.status}${code}).`);
    }
    return (await res.json()) as BrowsedDir;
  }

  private assertEnabled(): void {
    if (!this.isEnabled()) {
      throw new Error('Media picker no configurado (environment.media.endpoint vacío).');
    }
  }

  private async errorCode(res: Response): Promise<string> {
    const code = await res
      .json()
      .then((d) => (d as { error?: string }).error)
      .catch(() => null);
    return code ? `: ${code}` : '';
  }

  private toRelativeUrl(url: string): string {
    try {
      return new URL(url).pathname;
    } catch {
      return url;
    }
  }
}
