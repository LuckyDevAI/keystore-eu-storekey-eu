export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      audit_log: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: Json
          id: string
          target_id: string | null
          target_type: string | null
        }
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: Json
          id?: string
          target_id?: string | null
          target_type?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: Json
          id?: string
          target_id?: string | null
          target_type?: string | null
        }
        Relationships: []
      }
      blocked_accounts: {
        Row: {
          blocked_at: string
          blocked_by: string
          id: string
          is_active: boolean
          reason: string
          unblocked_at: string | null
          user_id: string
        }
        Insert: {
          blocked_at?: string
          blocked_by?: string
          id?: string
          is_active?: boolean
          reason: string
          unblocked_at?: string | null
          user_id: string
        }
        Update: {
          blocked_at?: string
          blocked_by?: string
          id?: string
          is_active?: boolean
          reason?: string
          unblocked_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          created_at: string
          icon_url: string | null
          id: string
          name: string
          slug: string
        }
        Insert: {
          created_at?: string
          icon_url?: string | null
          id?: string
          name: string
          slug: string
        }
        Update: {
          created_at?: string
          icon_url?: string | null
          id?: string
          name?: string
          slug?: string
        }
        Relationships: []
      }
      contact_messages: {
        Row: {
          created_at: string
          email: string
          id: string
          message: string
          name: string
          subject: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
          subject: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
          subject?: string
        }
        Relationships: []
      }
      license_activity: {
        Row: {
          action: string
          created_at: string
          device_id: string | null
          id: string
          license_id: string
          notes: string | null
          performed_by: string
        }
        Insert: {
          action: string
          created_at?: string
          device_id?: string | null
          id?: string
          license_id: string
          notes?: string | null
          performed_by: string
        }
        Update: {
          action?: string
          created_at?: string
          device_id?: string | null
          id?: string
          license_id?: string
          notes?: string | null
          performed_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "license_activity_license_id_fkey"
            columns: ["license_id"]
            isOneToOne: false
            referencedRelation: "licenses"
            referencedColumns: ["id"]
          },
        ]
      }
      license_claim_tokens: {
        Row: {
          buyer_id: string
          created_at: string
          expires_at: string
          id: string
          license_id: string
          order_id: string | null
          token: string
          used_at: string | null
        }
        Insert: {
          buyer_id: string
          created_at?: string
          expires_at?: string
          id?: string
          license_id: string
          order_id?: string | null
          token?: string
          used_at?: string | null
        }
        Update: {
          buyer_id?: string
          created_at?: string
          expires_at?: string
          id?: string
          license_id?: string
          order_id?: string | null
          token?: string
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "license_claim_tokens_license_id_fkey"
            columns: ["license_id"]
            isOneToOne: false
            referencedRelation: "licenses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "license_claim_tokens_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      licenses: {
        Row: {
          activated_at: string | null
          buyer_id: string
          created_at: string
          current_activations: number | null
          device_ids: string[] | null
          expires_at: string | null
          id: string
          license_key: string
          license_type: string
          max_activations: number | null
          notes: string | null
          order_id: string | null
          product_id: string
          reactivated_at: string | null
          status: string
          suspended_at: string | null
          updated_at: string
          vendor_id: string
        }
        Insert: {
          activated_at?: string | null
          buyer_id: string
          created_at?: string
          current_activations?: number | null
          device_ids?: string[] | null
          expires_at?: string | null
          id?: string
          license_key?: string
          license_type?: string
          max_activations?: number | null
          notes?: string | null
          order_id?: string | null
          product_id: string
          reactivated_at?: string | null
          status?: string
          suspended_at?: string | null
          updated_at?: string
          vendor_id: string
        }
        Update: {
          activated_at?: string | null
          buyer_id?: string
          created_at?: string
          current_activations?: number | null
          device_ids?: string[] | null
          expires_at?: string | null
          id?: string
          license_key?: string
          license_type?: string
          max_activations?: number | null
          notes?: string | null
          order_id?: string | null
          product_id?: string
          reactivated_at?: string | null
          status?: string
          suspended_at?: string | null
          updated_at?: string
          vendor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "licenses_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "licenses_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      malware_scans: {
        Row: {
          completed_at: string | null
          created_at: string
          file_hash: string | null
          file_name: string
          file_path: string
          file_size: number
          id: string
          internal_result: Json | null
          is_malware: boolean
          product_id: string | null
          scan_status: string
          threat_name: string | null
          uploaded_by: string
          virustotal_result: Json | null
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          file_hash?: string | null
          file_name: string
          file_path: string
          file_size: number
          id?: string
          internal_result?: Json | null
          is_malware?: boolean
          product_id?: string | null
          scan_status?: string
          threat_name?: string | null
          uploaded_by: string
          virustotal_result?: Json | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          file_hash?: string | null
          file_name?: string
          file_path?: string
          file_size?: number
          id?: string
          internal_result?: Json | null
          is_malware?: boolean
          product_id?: string | null
          scan_status?: string
          threat_name?: string | null
          uploaded_by?: string
          virustotal_result?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "malware_scans_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          amount: number
          buyer_id: string
          commission: number
          commission_rate: number
          created_at: string
          id: string
          license_key_delivered: string | null
          net_amount: number | null
          paid_at: string | null
          payout_completed_at: string | null
          payout_status: string
          product_id: string
          status: string
          stripe_payment_intent_id: string | null
          stripe_session_id: string | null
          stripe_transfer_id: string | null
          vendor_id: string
        }
        Insert: {
          amount: number
          buyer_id: string
          commission: number
          commission_rate?: number
          created_at?: string
          id?: string
          license_key_delivered?: string | null
          net_amount?: number | null
          paid_at?: string | null
          payout_completed_at?: string | null
          payout_status?: string
          product_id: string
          status?: string
          stripe_payment_intent_id?: string | null
          stripe_session_id?: string | null
          stripe_transfer_id?: string | null
          vendor_id: string
        }
        Update: {
          amount?: number
          buyer_id?: string
          commission?: number
          commission_rate?: number
          created_at?: string
          id?: string
          license_key_delivered?: string | null
          net_amount?: number | null
          paid_at?: string | null
          payout_completed_at?: string | null
          payout_status?: string
          product_id?: string
          status?: string
          stripe_payment_intent_id?: string | null
          stripe_session_id?: string | null
          stripe_transfer_id?: string | null
          vendor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          category: string
          category_id: string | null
          created_at: string
          currency: string
          description: string | null
          download_count: number | null
          file_scan_status: string | null
          file_url: string | null
          icon_url: string | null
          id: string
          name: string
          platform: string[] | null
          price: number
          rating: number | null
          screenshots: string[] | null
          status: string
          updated_at: string
          vendor_id: string
          version: string | null
        }
        Insert: {
          category?: string
          category_id?: string | null
          created_at?: string
          currency?: string
          description?: string | null
          download_count?: number | null
          file_scan_status?: string | null
          file_url?: string | null
          icon_url?: string | null
          id?: string
          name: string
          platform?: string[] | null
          price?: number
          rating?: number | null
          screenshots?: string[] | null
          status?: string
          updated_at?: string
          vendor_id: string
          version?: string | null
        }
        Update: {
          category?: string
          category_id?: string | null
          created_at?: string
          currency?: string
          description?: string | null
          download_count?: number | null
          file_scan_status?: string | null
          file_url?: string | null
          icon_url?: string | null
          id?: string
          name?: string
          platform?: string[] | null
          price?: number
          rating?: number | null
          screenshots?: string[] | null
          status?: string
          updated_at?: string
          vendor_id?: string
          version?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          commission_rate: number
          created_at: string
          display_name: string | null
          id: string
          stripe_account_id: string | null
          stripe_onboarding_complete: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          commission_rate?: number
          created_at?: string
          display_name?: string | null
          id?: string
          stripe_account_id?: string | null
          stripe_onboarding_complete?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          commission_rate?: number
          created_at?: string
          display_name?: string | null
          id?: string
          stripe_account_id?: string | null
          stripe_onboarding_complete?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      support_chat_messages: {
        Row: {
          created_at: string
          id: string
          message: Json
          role: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          message: Json
          role: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: Json
          role?: string
          user_id?: string
        }
        Relationships: []
      }
      support_ticket_messages: {
        Row: {
          author_id: string
          body: string
          created_at: string
          id: string
          ticket_id: string
        }
        Insert: {
          author_id: string
          body: string
          created_at?: string
          id?: string
          ticket_id: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          id?: string
          ticket_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_ticket_messages_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "support_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      support_tickets: {
        Row: {
          category: string
          contact_email: string
          created_at: string
          id: string
          message: string
          order_id: string | null
          status: string
          subject: string
          updated_at: string
          user_id: string
        }
        Insert: {
          category?: string
          contact_email: string
          created_at?: string
          id?: string
          message: string
          order_id?: string | null
          status?: string
          subject: string
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string
          contact_email?: string
          created_at?: string
          id?: string
          message?: string
          order_id?: string | null
          status?: string
          subject?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "support_tickets_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "manager" | "vendor" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "manager", "vendor", "user"],
    },
  },
} as const
