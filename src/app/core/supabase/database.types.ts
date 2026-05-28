// Supabase schema types.
//
// Hand-written to mirror `supabase/migrations/0001_foundation.sql` so the typed
// client works out of the box. Once your schema grows, REGENERATE this file from
// the live database (it will overwrite everything below):
//   npm run db:types         # uses the linked project (supabase link --project-ref <ref>)
// or: supabase gen types typescript --local > src/app/core/supabase/database.types.ts

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string | null;
          phone: string | null;
          default_shipping_address: Json | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name?: string | null;
          phone?: string | null;
          default_shipping_address?: Json | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string | null;
          phone?: string | null;
          default_shipping_address?: Json | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
