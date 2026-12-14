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
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      agent_messages: {
        Row: {
          created_at: string
          id: string
          message: NonNullable<Json>
          sdk_message_id: string
          thread_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message: NonNullable<Json>
          sdk_message_id: string
          thread_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: NonNullable<Json>
          sdk_message_id?: string
          thread_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "agent_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_threads: {
        Row: {
          created_at: string
          id: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      audit_log: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: NonNullable<Json>
          id: string
          target_id: string | null
          target_type: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          target_id?: string | null
          target_type?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          target_id?: string | null
          target_type?: string | null
        }
        Relationships: []
      }
      billing_charge_states: {
        Row: {
          payment_intent_id: string
          reversal_status: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          payment_intent_id: string
          reversal_status?: string | null
          updated_at?: string
        }
        Update: {
          payment_intent_id?: string
          reversal_status?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      billing_customers: {
        Row: {
          created_at: string
          stripe_customer_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          stripe_customer_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          stripe_customer_id?: string
          user_id?: string
        }
        Relationships: []
      }
      billing_events: {
        Row: {
          event_id: string
          event_type: string
          processed_at: string
        }
        ComputedFields: never
        Insert: {
          event_id: string
          event_type: string
          processed_at?: string
        }
        Update: {
          event_id?: string
          event_type?: string
          processed_at?: string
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
        ComputedFields: never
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
        ComputedFields: never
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
      compliance_checklist: {
        Row: {
          ambito: string
          attiva: boolean
          codice: string
          created_at: string
          gravita: string
          id: number
          regola: string
        }
        ComputedFields: never
        Insert: {
          ambito: string
          attiva?: boolean
          codice: string
          created_at?: string
          gravita?: string
          id?: never
          regola: string
        }
        Update: {
          ambito?: string
          attiva?: boolean
          codice?: string
          created_at?: string
          gravita?: string
          id?: never
          regola?: string
        }
        Relationships: []
      }
      compliance_reviews: {
        Row: {
          bozza_risposta: string | null
          contenuto: string
          created_at: string
          created_by: string | null
          id: number
          problemi: NonNullable<Json>
          prodotto: string | null
          punteggio: number | null
          tipo: string
          verdetto: string
        }
        ComputedFields: never
        Insert: {
          bozza_risposta?: string | null
          contenuto: string
          created_at?: string
          created_by?: string | null
          id?: never
          problemi?: NonNullable<Json>
          prodotto?: string | null
          punteggio?: number | null
          tipo: string
          verdetto: string
        }
        Update: {
          bozza_risposta?: string | null
          contenuto?: string
          created_at?: string
          created_by?: string | null
          id?: never
          problemi?: NonNullable<Json>
          prodotto?: string | null
          punteggio?: number | null
          tipo?: string
          verdetto?: string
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
        ComputedFields: never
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
      content_calendar: {
        Row: {
          content_library_id: number | null
          data_pubblicazione: string
          id: number
          piattaforma: string
          pubblicato_il: string | null
          stato: string
          testo_finale: string
        }
        ComputedFields: never
        Insert: {
          content_library_id?: number | null
          data_pubblicazione?: string
          id?: never
          piattaforma: string
          pubblicato_il?: string | null
          stato?: string
          testo_finale: string
        }
        Update: {
          content_library_id?: number | null
          data_pubblicazione?: string
          id?: never
          piattaforma?: string
          pubblicato_il?: string | null
          stato?: string
          testo_finale?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_calendar_content_library_id_fkey"
            columns: ["content_library_id"]
            isOneToOne: false
            referencedRelation: "content_library"
            referencedColumns: ["id"]
          },
        ]
      }
      content_library: {
        Row: {
          argomento: string
          created_at: string
          email_outreach: string | null
          id: number
          linkedin_post: string | null
          prodotto: string
          x_thread: Json | null
        }
        ComputedFields: never
        Insert: {
          argomento: string
          created_at?: string
          email_outreach?: string | null
          id?: never
          linkedin_post?: string | null
          prodotto: string
          x_thread?: Json | null
        }
        Update: {
          argomento?: string
          created_at?: string
          email_outreach?: string | null
          id?: never
          linkedin_post?: string | null
          prodotto?: string
          x_thread?: Json | null
        }
        Relationships: []
      }
      cron_secrets: {
        Row: {
          created_at: string
          name: string
          secret: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          name: string
          secret?: string
        }
        Update: {
          created_at?: string
          name?: string
          secret?: string
        }
        Relationships: []
      }
      guardian_checks: {
        Row: {
          azione_prioritaria: string | null
          checks: NonNullable<Json>
          created_at: string
          created_by: string | null
          id: number
          riassunto: string | null
          severita: string
        }
        ComputedFields: never
        Insert: {
          azione_prioritaria?: string | null
          checks?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          id?: never
          riassunto?: string | null
          severita?: string
        }
        Update: {
          azione_prioritaria?: string | null
          checks?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          id?: never
          riassunto?: string | null
          severita?: string
        }
        Relationships: []
      }
      knowledge_base: {
        Row: {
          argomento: string
          contenuto: string
          created_at: string
          id: string
          prodotto: string
          source_note: string | null
          verified: boolean
        }
        ComputedFields: never
        Insert: {
          argomento: string
          contenuto: string
          created_at?: string
          id?: string
          prodotto: string
          source_note?: string | null
          verified?: boolean
        }
        Update: {
          argomento?: string
          contenuto?: string
          created_at?: string
          id?: string
          prodotto?: string
          source_note?: string | null
          verified?: boolean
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
        ComputedFields: never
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
        ComputedFields: never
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
          billing_blocked: boolean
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
          subscription_id: string | null
          suspended_at: string | null
          updated_at: string
          vendor_id: string
        }
        ComputedFields: never
        Insert: {
          activated_at?: string | null
          billing_blocked?: boolean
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
          subscription_id?: string | null
          suspended_at?: string | null
          updated_at?: string
          vendor_id: string
        }
        Update: {
          activated_at?: string | null
          billing_blocked?: boolean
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
          subscription_id?: string | null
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
          {
            foreignKeyName: "licenses_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: true
            referencedRelation: "subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      login_attempts: {
        Row: {
          created_at: string
          email_hash: string
          id: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email_hash: string
          id?: number
        }
        Update: {
          created_at?: string
          email_hash?: string
          id?: number
        }
        Relationships: []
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
        ComputedFields: never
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
      onboarding_steps: {
        Row: {
          attivo: boolean
          id: number
          obiettivo: string
          prodotto: string
          prompt_ai: string
          step_numero: number
        }
        ComputedFields: never
        Insert: {
          attivo?: boolean
          id?: never
          obiettivo: string
          prodotto: string
          prompt_ai: string
          step_numero: number
        }
        Update: {
          attivo?: boolean
          id?: never
          obiettivo?: string
          prodotto?: string
          prompt_ai?: string
          step_numero?: number
        }
        Relationships: []
      }
      orders: {
        Row: {
          amount: number
          billing_period_end: string | null
          billing_period_start: string | null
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
          stripe_invoice_id: string | null
          stripe_payment_intent_id: string | null
          stripe_session_id: string | null
          stripe_transfer_id: string | null
          subscription_id: string | null
          vendor_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          billing_period_end?: string | null
          billing_period_start?: string | null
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
          stripe_invoice_id?: string | null
          stripe_payment_intent_id?: string | null
          stripe_session_id?: string | null
          stripe_transfer_id?: string | null
          subscription_id?: string | null
          vendor_id: string
        }
        Update: {
          amount?: number
          billing_period_end?: string | null
          billing_period_start?: string | null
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
          stripe_invoice_id?: string | null
          stripe_payment_intent_id?: string | null
          stripe_session_id?: string | null
          stripe_transfer_id?: string | null
          subscription_id?: string | null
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
          {
            foreignKeyName: "orders_subscription_fk"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "subscriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      outbox_messages: {
        Row: {
          corpo_messaggio: string | null
          creato_il: string
          id: number
          oggetto: string | null
          prodotto: string
          stato: string
          step_numero: number | null
          user_email: string
        }
        ComputedFields: never
        Insert: {
          corpo_messaggio?: string | null
          creato_il?: string
          id?: never
          oggetto?: string | null
          prodotto: string
          stato?: string
          step_numero?: number | null
          user_email: string
        }
        Update: {
          corpo_messaggio?: string | null
          creato_il?: string
          id?: never
          oggetto?: string | null
          prodotto?: string
          stato?: string
          step_numero?: number | null
          user_email?: string
        }
        Relationships: []
      }
      products: {
        Row: {
          activation_instructions: string | null
          activation_url: string | null
          billing_approved: boolean
          billing_interval: string | null
          billing_model: string
          category: string
          category_id: string | null
          created_at: string
          currency: string
          delivery_type: string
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
          stripe_price_id: string | null
          updated_at: string
          vendor_id: string
          version: string | null
        }
        ComputedFields: never
        Insert: {
          activation_instructions?: string | null
          activation_url?: string | null
          billing_approved?: boolean
          billing_interval?: string | null
          billing_model?: string
          category?: string
          category_id?: string | null
          created_at?: string
          currency?: string
          delivery_type?: string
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
          stripe_price_id?: string | null
          updated_at?: string
          vendor_id: string
          version?: string | null
        }
        Update: {
          activation_instructions?: string | null
          activation_url?: string | null
          billing_approved?: boolean
          billing_interval?: string | null
          billing_model?: string
          category?: string
          category_id?: string | null
          created_at?: string
          currency?: string
          delivery_type?: string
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
          stripe_price_id?: string | null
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
          no_refund_policy_accepted_at: string | null
          stripe_account_id: string | null
          stripe_onboarding_complete: boolean
          terms_accepted_at: string | null
          terms_version: string | null
          tutorial_seen_at: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          commission_rate?: number
          created_at?: string
          display_name?: string | null
          id?: string
          no_refund_policy_accepted_at?: string | null
          stripe_account_id?: string | null
          stripe_onboarding_complete?: boolean
          terms_accepted_at?: string | null
          terms_version?: string | null
          tutorial_seen_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          commission_rate?: number
          created_at?: string
          display_name?: string | null
          id?: string
          no_refund_policy_accepted_at?: string | null
          stripe_account_id?: string | null
          stripe_onboarding_complete?: boolean
          terms_accepted_at?: string | null
          terms_version?: string | null
          tutorial_seen_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      reports_digest: {
        Row: {
          created_at: string
          created_by: string | null
          digest: NonNullable<Json>
          id: number
          metriche: NonNullable<Json>
          periodo_giorni: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          digest: NonNullable<Json>
          id?: never
          metriche: NonNullable<Json>
          periodo_giorni: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          digest?: NonNullable<Json>
          id?: never
          metriche?: NonNullable<Json>
          periodo_giorni?: number
        }
        Relationships: []
      }
      sales_leads: {
        Row: {
          created_at: string
          cta_label: string
          id: string
          pitch: string
          product: string
          status: string
          thread_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          cta_label: string
          id?: string
          pitch: string
          product: string
          status?: string
          thread_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          cta_label?: string
          id?: string
          pitch?: string
          product?: string
          status?: string
          thread_id?: string
          user_id?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          buyer_id: string
          cancel_at_period_end: boolean
          commission_rate: number
          created_at: string
          current_period_end: string | null
          current_period_start: string | null
          id: string
          product_id: string
          status: string
          stripe_customer_id: string
          stripe_session_id: string | null
          stripe_subscription_id: string
          vendor_id: string
        }
        ComputedFields: never
        Insert: {
          buyer_id: string
          cancel_at_period_end?: boolean
          commission_rate?: number
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          product_id: string
          status?: string
          stripe_customer_id: string
          stripe_session_id?: string | null
          stripe_subscription_id: string
          vendor_id: string
        }
        Update: {
          buyer_id?: string
          cancel_at_period_end?: boolean
          commission_rate?: number
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          product_id?: string
          status?: string
          stripe_customer_id?: string
          stripe_session_id?: string | null
          stripe_subscription_id?: string
          vendor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      support_chat_messages: {
        Row: {
          created_at: string
          id: string
          message: NonNullable<Json>
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message: NonNullable<Json>
          role: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: NonNullable<Json>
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
        ComputedFields: never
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
        ComputedFields: never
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
      system_settings: {
        Row: {
          chiave: string
          descrizione: string | null
          updated_at: string
          valore: number
        }
        ComputedFields: never
        Insert: {
          chiave: string
          descrizione?: string | null
          updated_at?: string
          valore: number
        }
        Update: {
          chiave?: string
          descrizione?: string | null
          updated_at?: string
          valore?: number
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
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
      users_onboarding: {
        Row: {
          created_at: string
          id: number
          prodotto: string
          stato: string
          step_corrente: number
          updated_at: string
          user_email: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: never
          prodotto: string
          stato?: string
          step_corrente?: number
          updated_at?: string
          user_email: string
        }
        Update: {
          created_at?: string
          id?: never
          prodotto?: string
          stato?: string
          step_corrente?: number
          updated_at?: string
          user_email?: string
        }
        Relationships: []
      }
      wishlist_items: {
        Row: {
          created_at: string
          id: string
          product_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          product_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          product_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wishlist_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      apply_subscription_invoice: {
        Args: {
          p_amount_cents: number
          p_end: string
          p_invoice_id: string
          p_paid_at: string
          p_payment_intent: string
          p_start: string
          p_subscription_id: string
        }
        Returns: string
      }
      clear_login_failures: { Args: { p_email: string }; Returns: undefined }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      login_lock_minutes: { Args: { p_email: string }; Returns: number }
      my_license_keys: {
        Args: Record<PropertyKey, never>
        Returns: {
          id: string
          license_key: string
        }[]
      }
      reconcile_billing_charge: {
        Args: { p_payment_intent: string; p_status: string }
        Returns: undefined
      }
      record_login_failure: { Args: { p_email: string }; Returns: undefined }
      reset_login_failures: { Args: { p_email: string }; Returns: undefined }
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
