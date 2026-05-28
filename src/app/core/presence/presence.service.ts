import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, Signal, inject, signal } from '@angular/core';
import type { RealtimeChannel } from '@supabase/supabase-js';

import { SupabaseService } from '../supabase/supabase.service';

/** Shared Realtime presence topic. Visitors `track` themselves here; another
 *  surface (e.g. an admin dashboard) subscribes to count them. Runs over the
 *  anon key with no backing table. */
const CHANNEL = 'online';

/**
 * Realtime presence example (Supabase Channels). Generic and SSR-safe — a ready
 * pattern for "who's online" counters or collaborative cursors. No-op on the
 * server (no WebSocket during prerender).
 */
@Injectable({ providedIn: 'root' })
export class PresenceService {
  private readonly supabase = inject(SupabaseService);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  private visitorChannel: RealtimeChannel | null = null;
  private watchChannel: RealtimeChannel | null = null;
  private readonly onlineCount = signal(0);

  /** Announce this visitor on the shared presence channel. Idempotent; no-op on
   *  the server. The visitor stays announced until the tab closes. */
  joinAsVisitor(): void {
    if (!this.isBrowser || this.visitorChannel) return;
    const channel = this.supabase.client.channel(CHANNEL, {
      config: { presence: { key: this.randomKey() } },
    });
    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') {
        void channel.track({ role: 'visitor', at: Date.now() });
      }
    });
    this.visitorChannel = channel;
  }

  /** Live count of announced visitors. Subscribes WITHOUT tracking, so the
   *  watcher isn't counted. Returns a signal; pair with teardown(). */
  watchOnlineCount(): Signal<number> {
    if (!this.isBrowser || this.watchChannel) {
      return this.onlineCount.asReadonly();
    }
    const channel = this.supabase.client.channel(CHANNEL);
    const recount = (): void => this.onlineCount.set(this.countVisitors(channel));
    channel
      .on('presence', { event: 'sync' }, recount)
      .on('presence', { event: 'join' }, recount)
      .on('presence', { event: 'leave' }, recount)
      .subscribe();
    this.watchChannel = channel;
    return this.onlineCount.asReadonly();
  }

  /** Drop the watch channel (call from the consumer's ngOnDestroy). */
  teardown(): void {
    if (this.watchChannel) {
      void this.supabase.client.removeChannel(this.watchChannel);
      this.watchChannel = null;
    }
    this.onlineCount.set(0);
  }

  private countVisitors(channel: RealtimeChannel): number {
    const state = channel.presenceState<{ role?: string }>();
    let n = 0;
    for (const key of Object.keys(state)) {
      if (state[key]?.some((m) => m.role === 'visitor')) n++;
    }
    return n;
  }

  private randomKey(): string {
    return Math.random().toString(36).slice(2) + Date.now().toString(36);
  }
}
