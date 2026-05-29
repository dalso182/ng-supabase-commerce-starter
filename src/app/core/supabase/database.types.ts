// Supabase schema types.
//
// Hand-written for `profiles` only (the base table). The COMMERCE tables and
// RPCs (products, orders, coupons, …) are reached through `SupabaseService.db`
// (an untyped handle) until you link a project and regenerate this file:
//   npm run db:types      # supabase gen types typescript --linked
// After regenerating, the generated Database covers every table/RPC and you can
// switch the commerce services from `db` back to `client` for full type-safety.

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
