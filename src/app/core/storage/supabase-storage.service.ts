import { Injectable, inject } from '@angular/core';

import { SupabaseService } from '../supabase/supabase.service';

/**
 * Generic Supabase Storage helper: upload/remove files and resolve public or
 * signed URLs against a bucket. Pairs with the bucket + RLS template in
 * `supabase/migrations/0002_storage_example.sql.example`. Server-side rules
 * (RLS) enforce who can do what; this is just the client convenience layer.
 */
@Injectable({ providedIn: 'root' })
export class SupabaseStorageService {
  private readonly supabase = inject(SupabaseService);

  async upload(
    bucket: string,
    path: string,
    file: File,
    opts?: { upsert?: boolean },
  ): Promise<void> {
    const { error } = await this.supabase.client.storage.from(bucket).upload(path, file, {
      upsert: opts?.upsert ?? false,
      contentType: file.type || undefined,
    });
    if (error) throw error;
  }

  async remove(bucket: string, paths: string[]): Promise<void> {
    const { error } = await this.supabase.client.storage.from(bucket).remove(paths);
    if (error) throw error;
  }

  /** Public URL (only meaningful for public buckets). */
  getPublicUrl(bucket: string, path: string): string {
    return this.supabase.client.storage.from(bucket).getPublicUrl(path).data.publicUrl;
  }

  /** Time-limited signed URL for a private bucket. */
  async createSignedUrl(bucket: string, path: string, expiresInSec = 3600): Promise<string> {
    const { data, error } = await this.supabase.client.storage
      .from(bucket)
      .createSignedUrl(path, expiresInSec);
    if (error) throw error;
    return data.signedUrl;
  }
}
