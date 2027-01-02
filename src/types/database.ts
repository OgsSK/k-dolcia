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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      addresses: {
        Row: {
          city: string | null
          created_at: string | null
          district: string | null
          geocoded_at: string | null
          geocoded_label: string | null
          id: string
          is_default: boolean | null
          label: string | null
          landmark: string | null
          latitude: number | null
          location_enabled: boolean
          longitude: number | null
          phone: string | null
          place_id: string | null
          street: string | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          city?: string | null
          created_at?: string | null
          district?: string | null
          geocoded_at?: string | null
          geocoded_label?: string | null
          id?: string
          is_default?: boolean | null
          label?: string | null
          landmark?: string | null
          latitude?: number | null
          location_enabled?: boolean
          longitude?: number | null
          phone?: string | null
          place_id?: string | null
          street?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          city?: string | null
          created_at?: string | null
          district?: string | null
          geocoded_at?: string | null
          geocoded_label?: string | null
          id?: string
          is_default?: boolean | null
          label?: string | null
          landmark?: string | null
          latitude?: number | null
          location_enabled?: boolean
          longitude?: number | null
          phone?: string | null
          place_id?: string | null
          street?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      admin_logs: {
        Row: {
          action: string
          admin_id: string | null
          after_state: Json | null
          before_state: Json | null
          created_at: string | null
          entity_id: string | null
          entity_type: string | null
          id: string
          ip_address: unknown
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          admin_id?: string | null
          after_state?: Json | null
          before_state?: Json | null
          created_at?: string | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          ip_address?: unknown
          user_agent?: string | null
        }
        Update: {
          action?: string
          admin_id?: string | null
          after_state?: Json | null
          before_state?: Json | null
          created_at?: string | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          ip_address?: unknown
          user_agent?: string | null
        }
        Relationships: []
      }
      app_secrets: {
        Row: {
          created_at: string
          key: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          key: string
          value: NonNullable<Json>
        }
        Update: {
          created_at?: string
          key?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      cart_items: {
        Row: {
          cart_id: string
          created_at: string | null
          id: string
          notes: string | null
          product_id: string
          quantity: number
          selected_options: Json | null
          unit_price: number
          variant_id: string | null
        }
        ComputedFields: never
        Insert: {
          cart_id: string
          created_at?: string | null
          id?: string
          notes?: string | null
          product_id: string
          quantity: number
          selected_options?: Json | null
          unit_price: number
          variant_id?: string | null
        }
        Update: {
          cart_id?: string
          created_at?: string | null
          id?: string
          notes?: string | null
          product_id?: string
          quantity?: number
          selected_options?: Json | null
          unit_price?: number
          variant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "cart_items_cart_id_fkey"
            columns: ["cart_id"]
            isOneToOne: false
            referencedRelation: "carts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cart_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cart_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      carts: {
        Row: {
          created_at: string | null
          id: string
          reminder_sent_at: string | null
          session_token: string | null
          store_id: string | null
          updated_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          reminder_sent_at?: string | null
          session_token?: string | null
          store_id?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          reminder_sent_at?: string | null
          session_token?: string | null
          store_id?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "carts_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      commission_payments: {
        Row: {
          amount: number
          confirmed_at: string | null
          confirmed_by: string | null
          created_at: string
          created_by: string
          id: string
          method: Database["public"]["Enums"]["commission_payment_method"]
          notes: string | null
          payer_name: string | null
          payer_phone: string | null
          proof_path: string | null
          reference: string | null
          rejection_reason: string | null
          seller_id: string
          status: Database["public"]["Enums"]["commission_payment_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string
          created_by: string
          id?: string
          method: Database["public"]["Enums"]["commission_payment_method"]
          notes?: string | null
          payer_name?: string | null
          payer_phone?: string | null
          proof_path?: string | null
          reference?: string | null
          rejection_reason?: string | null
          seller_id: string
          status?: Database["public"]["Enums"]["commission_payment_status"]
          updated_at?: string
        }
        Update: {
          amount?: number
          confirmed_at?: string | null
          confirmed_by?: string | null
          created_at?: string
          created_by?: string
          id?: string
          method?: Database["public"]["Enums"]["commission_payment_method"]
          notes?: string | null
          payer_name?: string | null
          payer_phone?: string | null
          proof_path?: string | null
          reference?: string | null
          rejection_reason?: string | null
          seller_id?: string
          status?: Database["public"]["Enums"]["commission_payment_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "commission_payments_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "seller_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      commission_settings: {
        Row: {
          created_at: string | null
          ends_at: string | null
          id: string
          is_active: boolean | null
          is_promotional: boolean | null
          rate: number
          seller_id: string | null
          starts_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          ends_at?: string | null
          id?: string
          is_active?: boolean | null
          is_promotional?: boolean | null
          rate: number
          seller_id?: string | null
          starts_at?: string | null
        }
        Update: {
          created_at?: string | null
          ends_at?: string | null
          id?: string
          is_active?: boolean | null
          is_promotional?: boolean | null
          rate?: number
          seller_id?: string | null
          starts_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "commission_settings_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "seller_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      commissions: {
        Row: {
          base_amount: number
          commission_amount: number
          commission_rate: number | null
          commission_type: Database["public"]["Enums"]["commission_type"]
          created_at: string | null
          id: string
          is_promotional: boolean | null
          order_id: string
          seller_id: string
        }
        ComputedFields: never
        Insert: {
          base_amount: number
          commission_amount: number
          commission_rate?: number | null
          commission_type: Database["public"]["Enums"]["commission_type"]
          created_at?: string | null
          id?: string
          is_promotional?: boolean | null
          order_id: string
          seller_id: string
        }
        Update: {
          base_amount?: number
          commission_amount?: number
          commission_rate?: number | null
          commission_type?: Database["public"]["Enums"]["commission_type"]
          created_at?: string | null
          id?: string
          is_promotional?: boolean | null
          order_id?: string
          seller_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "commissions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "commissions_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "seller_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      delivery_zones: {
        Row: {
          city: string | null
          created_at: string | null
          estimated_minutes: number | null
          fee: number
          id: string
          is_active: boolean | null
          min_order_amount: number | null
          name: string
          store_id: string
        }
        ComputedFields: never
        Insert: {
          city?: string | null
          created_at?: string | null
          estimated_minutes?: number | null
          fee?: number
          id?: string
          is_active?: boolean | null
          min_order_amount?: number | null
          name: string
          store_id: string
        }
        Update: {
          city?: string | null
          created_at?: string | null
          estimated_minutes?: number | null
          fee?: number
          id?: string
          is_active?: boolean | null
          min_order_amount?: number | null
          name?: string
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "delivery_zones_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      drivers: {
        Row: {
          activated_at: string | null
          created_at: string | null
          created_by: string | null
          email: string
          full_name: string | null
          id: string
          invite_expires_at: string | null
          invite_token: string | null
          invited_at: string | null
          is_active: boolean
          is_primary: boolean
          is_suspended: boolean
          phone: string | null
          store_id: string
          suspended_at: string | null
          suspended_by: string | null
          updated_at: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          activated_at?: string | null
          created_at?: string | null
          created_by?: string | null
          email: string
          full_name?: string | null
          id?: string
          invite_expires_at?: string | null
          invite_token?: string | null
          invited_at?: string | null
          is_active?: boolean
          is_primary?: boolean
          is_suspended?: boolean
          phone?: string | null
          store_id: string
          suspended_at?: string | null
          suspended_by?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          activated_at?: string | null
          created_at?: string | null
          created_by?: string | null
          email?: string
          full_name?: string | null
          id?: string
          invite_expires_at?: string | null
          invite_token?: string | null
          invited_at?: string | null
          is_active?: boolean
          is_primary?: boolean
          is_suspended?: boolean
          phone?: string | null
          store_id?: string
          suspended_at?: string | null
          suspended_by?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "drivers_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "drivers_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "drivers_suspended_by_fkey"
            columns: ["suspended_by"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "drivers_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      favorites: {
        Row: {
          created_at: string | null
          id: string
          product_id: string | null
          store_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          product_id?: string | null
          store_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          product_id?: string | null
          store_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favorites_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "favorites_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      hero_settings: {
        Row: {
          autoplay_enabled: boolean
          cta_primary_href: string | null
          cta_primary_label: string | null
          cta_secondary_href: string | null
          cta_secondary_label: string | null
          eyebrow: string | null
          id: number
          image_alt: string | null
          image_url: string | null
          is_active: boolean | null
          subtitle: string | null
          title: string
          transition_ms: number
          updated_at: string | null
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          autoplay_enabled?: boolean
          cta_primary_href?: string | null
          cta_primary_label?: string | null
          cta_secondary_href?: string | null
          cta_secondary_label?: string | null
          eyebrow?: string | null
          id?: number
          image_alt?: string | null
          image_url?: string | null
          is_active?: boolean | null
          subtitle?: string | null
          title: string
          transition_ms?: number
          updated_at?: string | null
          updated_by?: string | null
        }
        Update: {
          autoplay_enabled?: boolean
          cta_primary_href?: string | null
          cta_primary_label?: string | null
          cta_secondary_href?: string | null
          cta_secondary_label?: string | null
          eyebrow?: string | null
          id?: number
          image_alt?: string | null
          image_url?: string | null
          is_active?: boolean | null
          subtitle?: string | null
          title?: string
          transition_ms?: number
          updated_at?: string | null
          updated_by?: string | null
        }
        Relationships: []
      }
      hero_slides: {
        Row: {
          created_at: string
          cta_primary_href: string | null
          cta_primary_label: string | null
          cta_secondary_href: string | null
          cta_secondary_label: string | null
          display_order: number
          duration_ms: number
          eyebrow: string | null
          id: string
          is_active: boolean
          media_alt: string | null
          media_type: string
          media_url: string
          poster_url: string | null
          subtitle: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          cta_primary_href?: string | null
          cta_primary_label?: string | null
          cta_secondary_href?: string | null
          cta_secondary_label?: string | null
          display_order?: number
          duration_ms?: number
          eyebrow?: string | null
          id?: string
          is_active?: boolean
          media_alt?: string | null
          media_type?: string
          media_url: string
          poster_url?: string | null
          subtitle?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          cta_primary_href?: string | null
          cta_primary_label?: string | null
          cta_secondary_href?: string | null
          cta_secondary_label?: string | null
          display_order?: number
          duration_ms?: number
          eyebrow?: string | null
          id?: string
          is_active?: boolean
          media_alt?: string | null
          media_type?: string
          media_url?: string
          poster_url?: string | null
          subtitle?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      incidents: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          order_id: string
          reported_by: string | null
          resolution_notes: string | null
          resolved_at: string | null
          status: Database["public"]["Enums"]["incident_status"] | null
          type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          order_id: string
          reported_by?: string | null
          resolution_notes?: string | null
          resolved_at?: string | null
          status?: Database["public"]["Enums"]["incident_status"] | null
          type: string
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          order_id?: string
          reported_by?: string | null
          resolution_notes?: string | null
          resolved_at?: string | null
          status?: Database["public"]["Enums"]["incident_status"] | null
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "incidents_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_preferences: {
        Row: {
          push_delivery: boolean
          push_orders: boolean
          push_payments: boolean
          push_promos: boolean
          push_reminders: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          push_delivery?: boolean
          push_orders?: boolean
          push_payments?: boolean
          push_promos?: boolean
          push_reminders?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          push_delivery?: boolean
          push_orders?: boolean
          push_payments?: boolean
          push_promos?: boolean
          push_reminders?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string | null
          channel: Database["public"]["Enums"]["notification_channel"] | null
          created_at: string | null
          data: Json | null
          id: string
          is_read: boolean | null
          read_at: string | null
          sent_at: string | null
          title: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          channel?: Database["public"]["Enums"]["notification_channel"] | null
          created_at?: string | null
          data?: Json | null
          id?: string
          is_read?: boolean | null
          read_at?: string | null
          sent_at?: string | null
          title: string
          type: string
          user_id: string
        }
        Update: {
          body?: string | null
          channel?: Database["public"]["Enums"]["notification_channel"] | null
          created_at?: string | null
          data?: Json | null
          id?: string
          is_read?: boolean | null
          read_at?: string | null
          sent_at?: string | null
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      order_items: {
        Row: {
          id: string
          line_total: number
          notes: string | null
          options_price: number | null
          order_id: string
          product_id: string | null
          product_image_url: string | null
          product_name: string
          quantity: number
          selected_options: Json | null
          unit_price: number
          variant_id: string | null
          variant_name: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          line_total: number
          notes?: string | null
          options_price?: number | null
          order_id: string
          product_id?: string | null
          product_image_url?: string | null
          product_name: string
          quantity: number
          selected_options?: Json | null
          unit_price: number
          variant_id?: string | null
          variant_name?: string | null
        }
        Update: {
          id?: string
          line_total?: number
          notes?: string | null
          options_price?: number | null
          order_id?: string
          product_id?: string | null
          product_image_url?: string | null
          product_name?: string
          quantity?: number
          selected_options?: Json | null
          unit_price?: number
          variant_id?: string | null
          variant_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      order_status_history: {
        Row: {
          changed_by: string | null
          created_at: string | null
          from_status: Database["public"]["Enums"]["order_status"] | null
          id: string
          notes: string | null
          order_id: string
          to_status: Database["public"]["Enums"]["order_status"]
        }
        ComputedFields: never
        Insert: {
          changed_by?: string | null
          created_at?: string | null
          from_status?: Database["public"]["Enums"]["order_status"] | null
          id?: string
          notes?: string | null
          order_id: string
          to_status: Database["public"]["Enums"]["order_status"]
        }
        Update: {
          changed_by?: string | null
          created_at?: string | null
          from_status?: Database["public"]["Enums"]["order_status"] | null
          id?: string
          notes?: string | null
          order_id?: string
          to_status?: Database["public"]["Enums"]["order_status"]
        }
        Relationships: [
          {
            foreignKeyName: "order_status_history_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          accepted_at: string | null
          awaiting_payment_since: string | null
          cancelled_at: string | null
          cancelled_reason: string | null
          client_id: string
          client_notes: string | null
          commission_amount: number | null
          commission_rate: number | null
          completed_at: string | null
          confirmed_at: string | null
          created_at: string | null
          currency: string | null
          delivered_at: string | null
          delivered_by: string | null
          delivered_via: string | null
          delivery_address: Json | null
          delivery_fee: number | null
          delivery_mode: Database["public"]["Enums"]["delivery_mode"]
          delivery_otp: string | null
          delivery_otp_attempts: number
          delivery_otp_generated_at: string | null
          delivery_otp_locked_until: string | null
          delivery_zone_id: string | null
          delivery_zone_name: string | null
          discount_amount: number | null
          driver_accepted_at: string | null
          driver_id: string | null
          driver_refusal_reason: string | null
          driver_refused_at: string | null
          driver_reminder_count: number
          id: string
          order_number: string
          payment_dispute_reason: string | null
          payment_disputed_at: string | null
          payment_expired_at: string | null
          payment_method: Database["public"]["Enums"]["payment_method"] | null
          payment_proof_url: string | null
          payment_reference: string | null
          payment_reminder_sent_at: string | null
          payment_sender_name: string | null
          payment_sender_phone: string | null
          payment_status: Database["public"]["Enums"]["payment_status"] | null
          payment_validated_at: string | null
          payment_validated_by: string | null
          promotion_code: string | null
          promotion_id: string | null
          promotion_name: string | null
          ready_at: string | null
          refusal_reason: string | null
          scheduled_for: string | null
          seller_net_amount: number | null
          seller_reminded_at: string | null
          seller_reminder_count: number
          service_fee: number | null
          status: Database["public"]["Enums"]["order_status"]
          store_id: string
          subtotal: number
          total: number
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          awaiting_payment_since?: string | null
          cancelled_at?: string | null
          cancelled_reason?: string | null
          client_id: string
          client_notes?: string | null
          commission_amount?: number | null
          commission_rate?: number | null
          completed_at?: string | null
          confirmed_at?: string | null
          created_at?: string | null
          currency?: string | null
          delivered_at?: string | null
          delivered_by?: string | null
          delivered_via?: string | null
          delivery_address?: Json | null
          delivery_fee?: number | null
          delivery_mode: Database["public"]["Enums"]["delivery_mode"]
          delivery_otp?: string | null
          delivery_otp_attempts?: number
          delivery_otp_generated_at?: string | null
          delivery_otp_locked_until?: string | null
          delivery_zone_id?: string | null
          delivery_zone_name?: string | null
          discount_amount?: number | null
          driver_accepted_at?: string | null
          driver_id?: string | null
          driver_refusal_reason?: string | null
          driver_refused_at?: string | null
          driver_reminder_count?: number
          id?: string
          order_number: string
          payment_dispute_reason?: string | null
          payment_disputed_at?: string | null
          payment_expired_at?: string | null
          payment_method?: Database["public"]["Enums"]["payment_method"] | null
          payment_proof_url?: string | null
          payment_reference?: string | null
          payment_reminder_sent_at?: string | null
          payment_sender_name?: string | null
          payment_sender_phone?: string | null
          payment_status?: Database["public"]["Enums"]["payment_status"] | null
          payment_validated_at?: string | null
          payment_validated_by?: string | null
          promotion_code?: string | null
          promotion_id?: string | null
          promotion_name?: string | null
          ready_at?: string | null
          refusal_reason?: string | null
          scheduled_for?: string | null
          seller_net_amount?: number | null
          seller_reminded_at?: string | null
          seller_reminder_count?: number
          service_fee?: number | null
          status?: Database["public"]["Enums"]["order_status"]
          store_id: string
          subtotal?: number
          total?: number
          updated_at?: string | null
        }
        Update: {
          accepted_at?: string | null
          awaiting_payment_since?: string | null
          cancelled_at?: string | null
          cancelled_reason?: string | null
          client_id?: string
          client_notes?: string | null
          commission_amount?: number | null
          commission_rate?: number | null
          completed_at?: string | null
          confirmed_at?: string | null
          created_at?: string | null
          currency?: string | null
          delivered_at?: string | null
          delivered_by?: string | null
          delivered_via?: string | null
          delivery_address?: Json | null
          delivery_fee?: number | null
          delivery_mode?: Database["public"]["Enums"]["delivery_mode"]
          delivery_otp?: string | null
          delivery_otp_attempts?: number
          delivery_otp_generated_at?: string | null
          delivery_otp_locked_until?: string | null
          delivery_zone_id?: string | null
          delivery_zone_name?: string | null
          discount_amount?: number | null
          driver_accepted_at?: string | null
          driver_id?: string | null
          driver_refusal_reason?: string | null
          driver_refused_at?: string | null
          driver_reminder_count?: number
          id?: string
          order_number?: string
          payment_dispute_reason?: string | null
          payment_disputed_at?: string | null
          payment_expired_at?: string | null
          payment_method?: Database["public"]["Enums"]["payment_method"] | null
          payment_proof_url?: string | null
          payment_reference?: string | null
          payment_reminder_sent_at?: string | null
          payment_sender_name?: string | null
          payment_sender_phone?: string | null
          payment_status?: Database["public"]["Enums"]["payment_status"] | null
          payment_validated_at?: string | null
          payment_validated_by?: string | null
          promotion_code?: string | null
          promotion_id?: string | null
          promotion_name?: string | null
          ready_at?: string | null
          refusal_reason?: string | null
          scheduled_for?: string | null
          seller_net_amount?: number | null
          seller_reminded_at?: string | null
          seller_reminder_count?: number
          service_fee?: number | null
          status?: Database["public"]["Enums"]["order_status"]
          store_id?: string
          subtotal?: number
          total?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "orders_delivered_by_fkey"
            columns: ["delivered_by"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_delivery_zone_id_fkey"
            columns: ["delivery_zone_id"]
            isOneToOne: false
            referencedRelation: "delivery_zones"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_driver_id_fkey"
            columns: ["driver_id"]
            isOneToOne: false
            referencedRelation: "drivers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_promotion_id_fkey"
            columns: ["promotion_id"]
            isOneToOne: false
            referencedRelation: "promotions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          collected_by: string | null
          created_at: string | null
          currency: string | null
          id: string
          method: Database["public"]["Enums"]["payment_method"]
          order_id: string
          paid_at: string | null
          provider: string | null
          provider_payload: Json | null
          provider_reference: string | null
          provider_transaction_id: string | null
          status: Database["public"]["Enums"]["payment_status"]
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          collected_by?: string | null
          created_at?: string | null
          currency?: string | null
          id?: string
          method: Database["public"]["Enums"]["payment_method"]
          order_id: string
          paid_at?: string | null
          provider?: string | null
          provider_payload?: Json | null
          provider_reference?: string | null
          provider_transaction_id?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          updated_at?: string | null
        }
        Update: {
          amount?: number
          collected_by?: string | null
          created_at?: string | null
          currency?: string | null
          id?: string
          method?: Database["public"]["Enums"]["payment_method"]
          order_id?: string
          paid_at?: string | null
          provider?: string | null
          provider_payload?: Json | null
          provider_reference?: string | null
          provider_transaction_id?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      payouts: {
        Row: {
          amount: number
          created_at: string | null
          id: string
          method: string | null
          notes: string | null
          period_end: string | null
          period_start: string | null
          processed_at: string | null
          processed_by: string | null
          reference: string | null
          seller_id: string
          status: Database["public"]["Enums"]["payout_status"] | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string | null
          id?: string
          method?: string | null
          notes?: string | null
          period_end?: string | null
          period_start?: string | null
          processed_at?: string | null
          processed_by?: string | null
          reference?: string | null
          seller_id: string
          status?: Database["public"]["Enums"]["payout_status"] | null
        }
        Update: {
          amount?: number
          created_at?: string | null
          id?: string
          method?: string | null
          notes?: string | null
          period_end?: string | null
          period_start?: string | null
          processed_at?: string | null
          processed_by?: string | null
          reference?: string | null
          seller_id?: string
          status?: Database["public"]["Enums"]["payout_status"] | null
        }
        Relationships: [
          {
            foreignKeyName: "payouts_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "seller_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_settings: {
        Row: {
          description: string | null
          key: string
          updated_at: string | null
          updated_by: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          description?: string | null
          key: string
          updated_at?: string | null
          updated_by?: string | null
          value: NonNullable<Json>
        }
        Update: {
          description?: string | null
          key?: string
          updated_at?: string | null
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      product_availability_slots: {
        Row: {
          current_orders: number | null
          date: string
          id: string
          is_available: boolean | null
          max_orders: number | null
          product_id: string
        }
        ComputedFields: never
        Insert: {
          current_orders?: number | null
          date: string
          id?: string
          is_available?: boolean | null
          max_orders?: number | null
          product_id: string
        }
        Update: {
          current_orders?: number | null
          date?: string
          id?: string
          is_available?: boolean | null
          max_orders?: number | null
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_availability_slots_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_categories: {
        Row: {
          created_at: string | null
          display_order: number | null
          icon_url: string | null
          id: string
          is_active: boolean | null
          name: string
          parent_id: string | null
          slug: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          display_order?: number | null
          icon_url?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          parent_id?: string | null
          slug: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          display_order?: number | null
          icon_url?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          parent_id?: string | null
          slug?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "product_categories_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "product_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      product_images: {
        Row: {
          alt_text: string | null
          created_at: string | null
          display_order: number | null
          id: string
          is_primary: boolean | null
          product_id: string
          url: string
        }
        ComputedFields: never
        Insert: {
          alt_text?: string | null
          created_at?: string | null
          display_order?: number | null
          id?: string
          is_primary?: boolean | null
          product_id: string
          url: string
        }
        Update: {
          alt_text?: string | null
          created_at?: string | null
          display_order?: number | null
          id?: string
          is_primary?: boolean | null
          product_id?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_images_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_option_groups: {
        Row: {
          created_at: string
          display_order: number
          id: string
          image_url: string | null
          is_required: boolean
          name: string
          product_id: string
          selection_type: Database["public"]["Enums"]["option_selection_type"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number
          id?: string
          image_url?: string | null
          is_required?: boolean
          name: string
          product_id: string
          selection_type?: Database["public"]["Enums"]["option_selection_type"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          image_url?: string | null
          is_required?: boolean
          name?: string
          product_id?: string
          selection_type?: Database["public"]["Enums"]["option_selection_type"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_option_groups_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_option_values: {
        Row: {
          additional_price: number | null
          display_order: number | null
          id: string
          is_active: boolean | null
          label: string
          option_id: string
        }
        ComputedFields: never
        Insert: {
          additional_price?: number | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          label: string
          option_id: string
        }
        Update: {
          additional_price?: number | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          label?: string
          option_id?: string
        }
        Relationships: []
      }
      product_options: {
        Row: {
          created_at: string
          display_order: number
          group_id: string
          id: string
          image_url: string | null
          is_active: boolean
          is_default: boolean
          name: string
          price_delta: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_order?: number
          group_id: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_default?: boolean
          name: string
          price_delta?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_order?: number
          group_id?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_default?: boolean
          name?: string
          price_delta?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_options_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "product_option_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      product_variants: {
        Row: {
          additional_price: number | null
          availability:
            | Database["public"]["Enums"]["product_availability"]
            | null
          description: string | null
          display_order: number | null
          id: string
          is_active: boolean | null
          is_default: boolean | null
          name: string
          price: number
          product_id: string
          stock_quantity: number | null
        }
        ComputedFields: never
        Insert: {
          additional_price?: number | null
          availability?:
            | Database["public"]["Enums"]["product_availability"]
            | null
          description?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          is_default?: boolean | null
          name: string
          price: number
          product_id: string
          stock_quantity?: number | null
        }
        Update: {
          additional_price?: number | null
          availability?:
            | Database["public"]["Enums"]["product_availability"]
            | null
          description?: string | null
          display_order?: number | null
          id?: string
          is_active?: boolean | null
          is_default?: boolean | null
          name?: string
          price?: number
          product_id?: string
          stock_quantity?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          allergens: string | null
          availability:
            | Database["public"]["Enums"]["product_availability"]
            | null
          average_rating: number | null
          base_price: number
          category_id: string | null
          created_at: string | null
          currency: string | null
          description: string | null
          id: string
          ingredients: string | null
          is_active: boolean | null
          is_customizable: boolean | null
          min_reservation_hours: number | null
          moderation_status:
            | Database["public"]["Enums"]["moderation_status"]
            | null
          name: string
          preparation_minutes: number | null
          requires_reservation: boolean | null
          sales_count: number | null
          shelf_life: string | null
          slug: string | null
          stock_quantity: number | null
          storage_conditions: string | null
          store_id: string
          total_reviews: number | null
          updated_at: string | null
          view_count: number | null
        }
        ComputedFields: never
        Insert: {
          allergens?: string | null
          availability?:
            | Database["public"]["Enums"]["product_availability"]
            | null
          average_rating?: number | null
          base_price: number
          category_id?: string | null
          created_at?: string | null
          currency?: string | null
          description?: string | null
          id?: string
          ingredients?: string | null
          is_active?: boolean | null
          is_customizable?: boolean | null
          min_reservation_hours?: number | null
          moderation_status?:
            | Database["public"]["Enums"]["moderation_status"]
            | null
          name: string
          preparation_minutes?: number | null
          requires_reservation?: boolean | null
          sales_count?: number | null
          shelf_life?: string | null
          slug?: string | null
          stock_quantity?: number | null
          storage_conditions?: string | null
          store_id: string
          total_reviews?: number | null
          updated_at?: string | null
          view_count?: number | null
        }
        Update: {
          allergens?: string | null
          availability?:
            | Database["public"]["Enums"]["product_availability"]
            | null
          average_rating?: number | null
          base_price?: number
          category_id?: string | null
          created_at?: string | null
          currency?: string | null
          description?: string | null
          id?: string
          ingredients?: string | null
          is_active?: boolean | null
          is_customizable?: boolean | null
          min_reservation_hours?: number | null
          moderation_status?:
            | Database["public"]["Enums"]["moderation_status"]
            | null
          name?: string
          preparation_minutes?: number | null
          requires_reservation?: boolean | null
          sales_count?: number | null
          shelf_life?: string | null
          slug?: string | null
          stock_quantity?: number | null
          storage_conditions?: string | null
          store_id?: string
          total_reviews?: number | null
          updated_at?: string | null
          view_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "product_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      promotion_redemptions: {
        Row: {
          created_at: string | null
          discount_amount: number
          id: string
          order_id: string
          promotion_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          discount_amount: number
          id?: string
          order_id: string
          promotion_id: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          discount_amount?: number
          id?: string
          order_id?: string
          promotion_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "promotion_redemptions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "promotion_redemptions_promotion_id_fkey"
            columns: ["promotion_id"]
            isOneToOne: false
            referencedRelation: "promotions"
            referencedColumns: ["id"]
          },
        ]
      }
      promotion_uses: {
        Row: {
          amount_discounted: number
          client_id: string
          id: string
          order_id: string
          promotion_id: string
          used_at: string
        }
        ComputedFields: never
        Insert: {
          amount_discounted: number
          client_id: string
          id?: string
          order_id: string
          promotion_id: string
          used_at?: string
        }
        Update: {
          amount_discounted?: number
          client_id?: string
          id?: string
          order_id?: string
          promotion_id?: string
          used_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "promotion_uses_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "promotion_uses_promotion_id_fkey"
            columns: ["promotion_id"]
            isOneToOne: false
            referencedRelation: "promotions"
            referencedColumns: ["id"]
          },
        ]
      }
      promotions: {
        Row: {
          code: string | null
          created_at: string | null
          created_by: string | null
          current_uses: number | null
          description: string | null
          ends_at: string
          funder: Database["public"]["Enums"]["promotion_funder"]
          id: string
          is_active: boolean | null
          max_discount: number | null
          max_discount_amount: number | null
          max_uses: number | null
          max_uses_per_user: number | null
          min_order_amount: number | null
          name: string
          seller_id: string | null
          starts_at: string
          store_id: string | null
          type: Database["public"]["Enums"]["promotion_type"]
          value: number
        }
        ComputedFields: never
        Insert: {
          code?: string | null
          created_at?: string | null
          created_by?: string | null
          current_uses?: number | null
          description?: string | null
          ends_at: string
          funder?: Database["public"]["Enums"]["promotion_funder"]
          id?: string
          is_active?: boolean | null
          max_discount?: number | null
          max_discount_amount?: number | null
          max_uses?: number | null
          max_uses_per_user?: number | null
          min_order_amount?: number | null
          name: string
          seller_id?: string | null
          starts_at: string
          store_id?: string | null
          type: Database["public"]["Enums"]["promotion_type"]
          value: number
        }
        Update: {
          code?: string | null
          created_at?: string | null
          created_by?: string | null
          current_uses?: number | null
          description?: string | null
          ends_at?: string
          funder?: Database["public"]["Enums"]["promotion_funder"]
          id?: string
          is_active?: boolean | null
          max_discount?: number | null
          max_discount_amount?: number | null
          max_uses?: number | null
          max_uses_per_user?: number | null
          min_order_amount?: number | null
          name?: string
          seller_id?: string | null
          starts_at?: string
          store_id?: string | null
          type?: Database["public"]["Enums"]["promotion_type"]
          value?: number
        }
        Relationships: [
          {
            foreignKeyName: "promotions_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "seller_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "promotions_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      push_broadcasts: {
        Row: {
          audience: string
          body: string
          created_at: string
          id: string
          recipients: number
          sent_by: string | null
          title: string
          url: string | null
        }
        ComputedFields: never
        Insert: {
          audience: string
          body: string
          created_at?: string
          id?: string
          recipients?: number
          sent_by?: string | null
          title: string
          url?: string | null
        }
        Update: {
          audience?: string
          body?: string
          created_at?: string
          id?: string
          recipients?: number
          sent_by?: string | null
          title?: string
          url?: string | null
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          last_used_at: string | null
          p256dh: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          last_used_at?: string | null
          p256dh: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          last_used_at?: string | null
          p256dh?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      rate_limits: {
        Row: {
          hits: number
          key: string
          window_start: string
        }
        ComputedFields: never
        Insert: {
          hits?: number
          key: string
          window_start?: string
        }
        Update: {
          hits?: number
          key?: string
          window_start?: string
        }
        Relationships: []
      }
      refund_messages: {
        Row: {
          attachments: NonNullable<Json>
          author_id: string
          author_role: string
          created_at: string
          id: string
          message: string
          refund_id: string
        }
        ComputedFields: never
        Insert: {
          attachments?: NonNullable<Json>
          author_id: string
          author_role: string
          created_at?: string
          id?: string
          message: string
          refund_id: string
        }
        Update: {
          attachments?: NonNullable<Json>
          author_id?: string
          author_role?: string
          created_at?: string
          id?: string
          message?: string
          refund_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "refund_messages_refund_id_fkey"
            columns: ["refund_id"]
            isOneToOne: false
            referencedRelation: "refunds"
            referencedColumns: ["id"]
          },
        ]
      }
      refunds: {
        Row: {
          amount: number
          approved_amount: number | null
          attachments: Json | null
          automatic: boolean | null
          category: string | null
          commission_refunded: number | null
          completed_at: string | null
          completed_by: string | null
          created_at: string | null
          decision_at: string | null
          decision_by: string | null
          decision_reason: string | null
          escalated_at: string | null
          escalation_reason: string | null
          id: string
          info_requested_at: string | null
          info_requested_by: string | null
          initiated_by: string | null
          notes: string | null
          order_id: string
          payment_id: string | null
          processed_at: string | null
          reason: string
          refund_reference: string | null
          refund_type: string | null
          refusal_reason: string | null
          requested_amount: number | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["refund_status"] | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          approved_amount?: number | null
          attachments?: Json | null
          automatic?: boolean | null
          category?: string | null
          commission_refunded?: number | null
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string | null
          decision_at?: string | null
          decision_by?: string | null
          decision_reason?: string | null
          escalated_at?: string | null
          escalation_reason?: string | null
          id?: string
          info_requested_at?: string | null
          info_requested_by?: string | null
          initiated_by?: string | null
          notes?: string | null
          order_id: string
          payment_id?: string | null
          processed_at?: string | null
          reason: string
          refund_reference?: string | null
          refund_type?: string | null
          refusal_reason?: string | null
          requested_amount?: number | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["refund_status"] | null
        }
        Update: {
          amount?: number
          approved_amount?: number | null
          attachments?: Json | null
          automatic?: boolean | null
          category?: string | null
          commission_refunded?: number | null
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string | null
          decision_at?: string | null
          decision_by?: string | null
          decision_reason?: string | null
          escalated_at?: string | null
          escalation_reason?: string | null
          id?: string
          info_requested_at?: string | null
          info_requested_by?: string | null
          initiated_by?: string | null
          notes?: string | null
          order_id?: string
          payment_id?: string | null
          processed_at?: string | null
          reason?: string
          refund_reference?: string | null
          refund_type?: string | null
          refusal_reason?: string | null
          requested_amount?: number | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["refund_status"] | null
        }
        Relationships: [
          {
            foreignKeyName: "refunds_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "refunds_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
        ]
      }
      review_reports: {
        Row: {
          created_at: string | null
          id: string
          reason: string
          reported_by: string | null
          review_id: string
          status: Database["public"]["Enums"]["moderation_status"] | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          reason: string
          reported_by?: string | null
          review_id: string
          status?: Database["public"]["Enums"]["moderation_status"] | null
        }
        Update: {
          created_at?: string | null
          id?: string
          reason?: string
          reported_by?: string | null
          review_id?: string
          status?: Database["public"]["Enums"]["moderation_status"] | null
        }
        Relationships: [
          {
            foreignKeyName: "review_reports_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: false
            referencedRelation: "reviews"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          aspects: Json | null
          author_name: string | null
          client_id: string
          comment: string | null
          created_at: string | null
          flagged_count: number | null
          id: string
          is_anonymous: boolean
          is_verified: boolean | null
          moderation_status:
            | Database["public"]["Enums"]["moderation_status"]
            | null
          order_id: string
          product_id: string | null
          rating: number
          seller_replied_at: string | null
          seller_reply: string | null
          store_id: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          aspects?: Json | null
          author_name?: string | null
          client_id: string
          comment?: string | null
          created_at?: string | null
          flagged_count?: number | null
          id?: string
          is_anonymous?: boolean
          is_verified?: boolean | null
          moderation_status?:
            | Database["public"]["Enums"]["moderation_status"]
            | null
          order_id: string
          product_id?: string | null
          rating: number
          seller_replied_at?: string | null
          seller_reply?: string | null
          store_id: string
          updated_at?: string | null
        }
        Update: {
          aspects?: Json | null
          author_name?: string | null
          client_id?: string
          comment?: string | null
          created_at?: string | null
          flagged_count?: number | null
          id?: string
          is_anonymous?: boolean
          is_verified?: boolean | null
          moderation_status?:
            | Database["public"]["Enums"]["moderation_status"]
            | null
          order_id?: string
          product_id?: string | null
          rating?: number
          seller_replied_at?: string | null
          seller_reply?: string | null
          store_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reviews_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      seller_documents: {
        Row: {
          created_at: string | null
          document_type: string
          file_url: string
          id: string
          notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          seller_id: string
          status: Database["public"]["Enums"]["moderation_status"] | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          document_type: string
          file_url: string
          id?: string
          notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          seller_id: string
          status?: Database["public"]["Enums"]["moderation_status"] | null
        }
        Update: {
          created_at?: string | null
          document_type?: string
          file_url?: string
          id?: string
          notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          seller_id?: string
          status?: Database["public"]["Enums"]["moderation_status"] | null
        }
        Relationships: [
          {
            foreignKeyName: "seller_documents_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "seller_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      seller_profiles: {
        Row: {
          activity_type: Database["public"]["Enums"]["seller_activity_type"]
          approved_at: string | null
          approved_by: string | null
          business_name: string
          commission_cycle_started_at: string | null
          commission_due_at: string | null
          commission_invoice_amount: number | null
          commission_invoice_period: string | null
          commission_invoice_sent_at: string | null
          commission_last_reminder_at: string | null
          commission_overdue_since: string | null
          commission_pre_reminder_at: string | null
          contact_email: string | null
          contact_phone: string | null
          created_at: string | null
          deleted_at: string | null
          description: string | null
          id: string
          legal_info: Json | null
          payout_method: Json | null
          rejected_reason: string | null
          status: Database["public"]["Enums"]["seller_status"]
          submitted_at: string | null
          suspended_at: string | null
          suspended_by: string | null
          suspension_reason: string | null
          updated_at: string | null
          user_id: string
          verification_notes: string | null
        }
        ComputedFields: never
        Insert: {
          activity_type: Database["public"]["Enums"]["seller_activity_type"]
          approved_at?: string | null
          approved_by?: string | null
          business_name: string
          commission_cycle_started_at?: string | null
          commission_due_at?: string | null
          commission_invoice_amount?: number | null
          commission_invoice_period?: string | null
          commission_invoice_sent_at?: string | null
          commission_last_reminder_at?: string | null
          commission_overdue_since?: string | null
          commission_pre_reminder_at?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string | null
          deleted_at?: string | null
          description?: string | null
          id?: string
          legal_info?: Json | null
          payout_method?: Json | null
          rejected_reason?: string | null
          status?: Database["public"]["Enums"]["seller_status"]
          submitted_at?: string | null
          suspended_at?: string | null
          suspended_by?: string | null
          suspension_reason?: string | null
          updated_at?: string | null
          user_id: string
          verification_notes?: string | null
        }
        Update: {
          activity_type?: Database["public"]["Enums"]["seller_activity_type"]
          approved_at?: string | null
          approved_by?: string | null
          business_name?: string
          commission_cycle_started_at?: string | null
          commission_due_at?: string | null
          commission_invoice_amount?: number | null
          commission_invoice_period?: string | null
          commission_invoice_sent_at?: string | null
          commission_last_reminder_at?: string | null
          commission_overdue_since?: string | null
          commission_pre_reminder_at?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string | null
          deleted_at?: string | null
          description?: string | null
          id?: string
          legal_info?: Json | null
          payout_method?: Json | null
          rejected_reason?: string | null
          status?: Database["public"]["Enums"]["seller_status"]
          submitted_at?: string | null
          suspended_at?: string | null
          suspended_by?: string | null
          suspension_reason?: string | null
          updated_at?: string | null
          user_id?: string
          verification_notes?: string | null
        }
        Relationships: []
      }
      store_closures: {
        Row: {
          created_at: string | null
          end_date: string
          id: string
          reason: string | null
          start_date: string
          store_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          end_date: string
          id?: string
          reason?: string | null
          start_date: string
          store_id: string
        }
        Update: {
          created_at?: string | null
          end_date?: string
          id?: string
          reason?: string | null
          start_date?: string
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_closures_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_hours: {
        Row: {
          close_time: string | null
          day_of_week: number
          id: string
          is_closed: boolean | null
          open_time: string | null
          store_id: string
        }
        ComputedFields: never
        Insert: {
          close_time?: string | null
          day_of_week: number
          id?: string
          is_closed?: boolean | null
          open_time?: string | null
          store_id: string
        }
        Update: {
          close_time?: string | null
          day_of_week?: number
          id?: string
          is_closed?: boolean | null
          open_time?: string | null
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_hours_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_reports: {
        Row: {
          category: string
          created_at: string
          id: string
          reason: string
          reporter_id: string
          resolution_note: string | null
          resolved_at: string | null
          resolved_by: string | null
          seen_at: string | null
          seen_by: string | null
          status: Database["public"]["Enums"]["store_report_status"]
          store_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          id?: string
          reason: string
          reporter_id: string
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          seen_at?: string | null
          seen_by?: string | null
          status?: Database["public"]["Enums"]["store_report_status"]
          store_id: string
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          reason?: string
          reporter_id?: string
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          seen_at?: string | null
          seen_by?: string | null
          status?: Database["public"]["Enums"]["store_report_status"]
          store_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_reports_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      stores: {
        Row: {
          accepts_cash_on_delivery: boolean
          accepts_delivery: boolean | null
          accepts_online_payment: boolean
          accepts_pickup: boolean | null
          address_text: string | null
          auto_assign_drivers: boolean
          average_rating: number | null
          business_hours: Json | null
          city: string | null
          commission_exempt: boolean
          commission_exempt_note: string | null
          commission_exempt_since: string | null
          commission_rate: number | null
          commission_suspended_at: string | null
          commission_suspended_mode: string | null
          cover_url: string | null
          created_at: string | null
          deleted_at: string | null
          deletion_reason: string | null
          description: string | null
          district: string | null
          email: string | null
          geocoded_at: string | null
          geocoded_label: string | null
          id: string
          is_active: boolean | null
          is_manually_closed: boolean
          is_open: boolean | null
          landmark: string | null
          latitude: number | null
          logo_url: string | null
          longitude: number | null
          manually_closed_reason: string | null
          manually_closed_until: string | null
          max_concurrent_orders: number | null
          min_preparation_minutes: number | null
          mobile_money_number: string | null
          mobile_money_provider: string
          mobile_money_provider_label: string | null
          moderation_status:
            | Database["public"]["Enums"]["moderation_status"]
            | null
          name: string
          online_payment_instructions: string | null
          phone: string | null
          place_id: string | null
          seller_id: string
          slug: string
          status_note: string | null
          timezone: string
          total_reviews: number | null
          updated_at: string | null
          whatsapp_phone: string | null
        }
        ComputedFields: never
        Insert: {
          accepts_cash_on_delivery?: boolean
          accepts_delivery?: boolean | null
          accepts_online_payment?: boolean
          accepts_pickup?: boolean | null
          address_text?: string | null
          auto_assign_drivers?: boolean
          average_rating?: number | null
          business_hours?: Json | null
          city?: string | null
          commission_exempt?: boolean
          commission_exempt_note?: string | null
          commission_exempt_since?: string | null
          commission_rate?: number | null
          commission_suspended_at?: string | null
          commission_suspended_mode?: string | null
          cover_url?: string | null
          created_at?: string | null
          deleted_at?: string | null
          deletion_reason?: string | null
          description?: string | null
          district?: string | null
          email?: string | null
          geocoded_at?: string | null
          geocoded_label?: string | null
          id?: string
          is_active?: boolean | null
          is_manually_closed?: boolean
          is_open?: boolean | null
          landmark?: string | null
          latitude?: number | null
          logo_url?: string | null
          longitude?: number | null
          manually_closed_reason?: string | null
          manually_closed_until?: string | null
          max_concurrent_orders?: number | null
          min_preparation_minutes?: number | null
          mobile_money_number?: string | null
          mobile_money_provider?: string
          mobile_money_provider_label?: string | null
          moderation_status?:
            | Database["public"]["Enums"]["moderation_status"]
            | null
          name: string
          online_payment_instructions?: string | null
          phone?: string | null
          place_id?: string | null
          seller_id: string
          slug: string
          status_note?: string | null
          timezone?: string
          total_reviews?: number | null
          updated_at?: string | null
          whatsapp_phone?: string | null
        }
        Update: {
          accepts_cash_on_delivery?: boolean
          accepts_delivery?: boolean | null
          accepts_online_payment?: boolean
          accepts_pickup?: boolean | null
          address_text?: string | null
          auto_assign_drivers?: boolean
          average_rating?: number | null
          business_hours?: Json | null
          city?: string | null
          commission_exempt?: boolean
          commission_exempt_note?: string | null
          commission_exempt_since?: string | null
          commission_rate?: number | null
          commission_suspended_at?: string | null
          commission_suspended_mode?: string | null
          cover_url?: string | null
          created_at?: string | null
          deleted_at?: string | null
          deletion_reason?: string | null
          description?: string | null
          district?: string | null
          email?: string | null
          geocoded_at?: string | null
          geocoded_label?: string | null
          id?: string
          is_active?: boolean | null
          is_manually_closed?: boolean
          is_open?: boolean | null
          landmark?: string | null
          latitude?: number | null
          logo_url?: string | null
          longitude?: number | null
          manually_closed_reason?: string | null
          manually_closed_until?: string | null
          max_concurrent_orders?: number | null
          min_preparation_minutes?: number | null
          mobile_money_number?: string | null
          mobile_money_provider?: string
          mobile_money_provider_label?: string | null
          moderation_status?:
            | Database["public"]["Enums"]["moderation_status"]
            | null
          name?: string
          online_payment_instructions?: string | null
          phone?: string | null
          place_id?: string | null
          seller_id?: string
          slug?: string
          status_note?: string | null
          timezone?: string
          total_reviews?: number | null
          updated_at?: string | null
          whatsapp_phone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stores_seller_id_fkey"
            columns: ["seller_id"]
            isOneToOne: false
            referencedRelation: "seller_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      support_tickets: {
        Row: {
          assigned_to: string | null
          category: Database["public"]["Enums"]["ticket_category"]
          created_at: string | null
          created_by: string
          description: string
          id: string
          order_id: string | null
          priority: number | null
          resolved_at: string | null
          status: Database["public"]["Enums"]["ticket_status"] | null
          store_id: string | null
          subject: string
          ticket_number: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          category: Database["public"]["Enums"]["ticket_category"]
          created_at?: string | null
          created_by: string
          description: string
          id?: string
          order_id?: string | null
          priority?: number | null
          resolved_at?: string | null
          status?: Database["public"]["Enums"]["ticket_status"] | null
          store_id?: string | null
          subject: string
          ticket_number: string
          updated_at?: string | null
        }
        Update: {
          assigned_to?: string | null
          category?: Database["public"]["Enums"]["ticket_category"]
          created_at?: string | null
          created_by?: string
          description?: string
          id?: string
          order_id?: string | null
          priority?: number | null
          resolved_at?: string | null
          status?: Database["public"]["Enums"]["ticket_status"] | null
          store_id?: string | null
          subject?: string
          ticket_number?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "support_tickets_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_tickets_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      ticket_messages: {
        Row: {
          attachments: Json | null
          created_at: string | null
          id: string
          is_internal: boolean | null
          message: string
          sender_id: string
          ticket_id: string
        }
        ComputedFields: never
        Insert: {
          attachments?: Json | null
          created_at?: string | null
          id?: string
          is_internal?: boolean | null
          message: string
          sender_id: string
          ticket_id: string
        }
        Update: {
          attachments?: Json | null
          created_at?: string | null
          id?: string
          is_internal?: boolean | null
          message?: string
          sender_id?: string
          ticket_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ticket_messages_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "support_tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      user_profiles: {
        Row: {
          avatar_url: string | null
          created_at: string | null
          deleted_at: string | null
          deletion_reason: string | null
          email: string | null
          first_name: string | null
          id: string
          is_active: boolean | null
          last_login_at: string | null
          last_name: string | null
          orders_seen_at: string | null
          phone: string | null
          phone_verified: boolean | null
          preferred_language: string | null
          role: Database["public"]["Enums"]["user_role"]
          suspended_at: string | null
          suspended_by: string | null
          suspension_reason: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string | null
          deleted_at?: string | null
          deletion_reason?: string | null
          email?: string | null
          first_name?: string | null
          id: string
          is_active?: boolean | null
          last_login_at?: string | null
          last_name?: string | null
          orders_seen_at?: string | null
          phone?: string | null
          phone_verified?: boolean | null
          preferred_language?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          suspended_at?: string | null
          suspended_by?: string | null
          suspension_reason?: string | null
          updated_at?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string | null
          deleted_at?: string | null
          deletion_reason?: string | null
          email?: string | null
          first_name?: string | null
          id?: string
          is_active?: boolean | null
          last_login_at?: string | null
          last_name?: string | null
          orders_seen_at?: string | null
          phone?: string | null
          phone_verified?: boolean | null
          preferred_language?: string | null
          role?: Database["public"]["Enums"]["user_role"]
          suspended_at?: string | null
          suspended_by?: string | null
          suspension_reason?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "user_profiles_suspended_by_fkey"
            columns: ["suspended_by"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_delete_user_identities: {
        Args: { p_user_id: string }
        Returns: undefined
      }
      commission_seller_summary: {
        Args: { p_cutoff: string; p_seller: string }
        Returns: {
          billed_commission: number
          billed_refunded: number
          billed_revenue: number
          current_commission: number
          current_refunded: number
          current_revenue: number
          paid: number
          pending: number
          pending_count: number
        }[]
      }
      current_driver_id: { Args: Record<PropertyKey, never>; Returns: string }
      current_user_role: {
        Args: Record<PropertyKey, never>
        Returns: Database["public"]["Enums"]["user_role"]
      }
      get_store_open_info: { Args: { p_store_id: string }; Returns: Json }
      haversine_km: {
        Args: { lat1: number; lat2: number; lon1: number; lon2: number }
        Returns: number
      }
      hit_rate_limit: {
        Args: { p_key: string; p_max: number; p_window_seconds: number }
        Returns: boolean
      }
      increment_promotion_uses: {
        Args: { p_promo_id: string }
        Returns: undefined
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_privileged_caller: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_store_open: { Args: { p_store_id: string }; Returns: boolean }
      is_store_owner: { Args: { p_store_id: string }; Returns: boolean }
      kd_call_order_reminders: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      kd_call_payment_reminders: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      owns_store: { Args: { store_uuid: string }; Returns: boolean }
      seller_deletion_blockers: { Args: { p_seller: string }; Returns: Json }
      show_limit: { Args: Record<PropertyKey, never>; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
      store_deletion_blockers: { Args: { p_store_id: string }; Returns: Json }
      validate_delivery_otp: {
        Args: { p_order_id: string; p_otp: string }
        Returns: Json
      }
    }
    Enums: {
      commission_payment_method:
        | "orange_money"
        | "moov_money"
        | "wave"
        | "bank_transfer"
        | "cash"
        | "other"
      commission_payment_status: "pending" | "confirmed" | "rejected"
      commission_type: "percentage" | "fixed"
      delivery_mode:
        | "seller_delivery"
        | "partner_delivery"
        | "click_and_collect"
      incident_status: "open" | "investigating" | "resolved" | "rejected"
      moderation_status:
        | "pending"
        | "approved"
        | "rejected"
        | "hidden"
        | "flagged"
        | "suspended"
      notification_channel: "in_app" | "email" | "sms" | "whatsapp" | "push"
      option_selection_type: "single" | "multiple"
      order_status:
        | "pending_confirmation"
        | "accepted"
        | "preparing"
        | "ready_for_pickup"
        | "awaiting_delivery"
        | "in_delivery"
        | "delivered"
        | "completed"
        | "refused"
        | "cancelled"
        | "refund_in_progress"
        | "refunded"
        | "awaiting_payment"
      payment_method:
        | "cash_on_delivery"
        | "orange_money"
        | "moov_money"
        | "wave"
        | "other"
        | "online_transfer"
      payment_status:
        | "pending"
        | "processing"
        | "succeeded"
        | "failed"
        | "cancelled"
        | "refunded"
        | "partially_refunded"
      payout_status: "pending" | "processing" | "paid" | "failed"
      product_availability:
        | "available"
        | "on_reservation"
        | "scheduled"
        | "unavailable"
        | "sold_out"
      promotion_funder: "platform" | "seller"
      promotion_scope: "all" | "products" | "categories" | "delivery"
      promotion_type: "fixed_amount" | "percentage" | "free_delivery"
      refund_status:
        | "pending"
        | "approved"
        | "processing"
        | "completed"
        | "rejected"
        | "info_requested"
        | "info_provided"
        | "escalated"
      seller_activity_type:
        | "particulier"
        | "patissier_independant"
        | "patisserie"
        | "boulangerie"
        | "glacier"
        | "chocolatier"
        | "salon_de_the"
        | "cafe"
        | "boutique_specialisee"
        | "evenementiel"
        | "autre"
      seller_status:
        | "draft"
        | "submitted"
        | "under_review"
        | "info_requested"
        | "approved"
        | "rejected"
        | "suspended"
        | "disabled"
      store_report_status: "pending" | "reviewed" | "resolved" | "dismissed"
      ticket_category:
        | "account"
        | "order"
        | "payment"
        | "delivery"
        | "product"
        | "seller"
        | "refund"
        | "technical"
        | "other"
      ticket_status:
        | "open"
        | "in_progress"
        | "waiting_customer"
        | "resolved"
        | "closed"
      user_role:
        | "client"
        | "seller"
        | "store_manager"
        | "support"
        | "moderator"
        | "admin"
        | "super_admin"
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
      commission_payment_method: [
        "orange_money",
        "moov_money",
        "wave",
        "bank_transfer",
        "cash",
        "other",
      ],
      commission_payment_status: ["pending", "confirmed", "rejected"],
      commission_type: ["percentage", "fixed"],
      delivery_mode: [
        "seller_delivery",
        "partner_delivery",
        "click_and_collect",
      ],
      incident_status: ["open", "investigating", "resolved", "rejected"],
      moderation_status: [
        "pending",
        "approved",
        "rejected",
        "hidden",
        "flagged",
        "suspended",
      ],
      notification_channel: ["in_app", "email", "sms", "whatsapp", "push"],
      option_selection_type: ["single", "multiple"],
      order_status: [
        "pending_confirmation",
        "accepted",
        "preparing",
        "ready_for_pickup",
        "awaiting_delivery",
        "in_delivery",
        "delivered",
        "completed",
        "refused",
        "cancelled",
        "refund_in_progress",
        "refunded",
        "awaiting_payment",
      ],
      payment_method: [
        "cash_on_delivery",
        "orange_money",
        "moov_money",
        "wave",
        "other",
        "online_transfer",
      ],
      payment_status: [
        "pending",
        "processing",
        "succeeded",
        "failed",
        "cancelled",
        "refunded",
        "partially_refunded",
      ],
      payout_status: ["pending", "processing", "paid", "failed"],
      product_availability: [
        "available",
        "on_reservation",
        "scheduled",
        "unavailable",
        "sold_out",
      ],
      promotion_funder: ["platform", "seller"],
      promotion_scope: ["all", "products", "categories", "delivery"],
      promotion_type: ["fixed_amount", "percentage", "free_delivery"],
      refund_status: [
        "pending",
        "approved",
        "processing",
        "completed",
        "rejected",
        "info_requested",
        "info_provided",
        "escalated",
      ],
      seller_activity_type: [
        "particulier",
        "patissier_independant",
        "patisserie",
        "boulangerie",
        "glacier",
        "chocolatier",
        "salon_de_the",
        "cafe",
        "boutique_specialisee",
        "evenementiel",
        "autre",
      ],
      seller_status: [
        "draft",
        "submitted",
        "under_review",
        "info_requested",
        "approved",
        "rejected",
        "suspended",
        "disabled",
      ],
      store_report_status: ["pending", "reviewed", "resolved", "dismissed"],
      ticket_category: [
        "account",
        "order",
        "payment",
        "delivery",
        "product",
        "seller",
        "refund",
        "technical",
        "other",
      ],
      ticket_status: [
        "open",
        "in_progress",
        "waiting_customer",
        "resolved",
        "closed",
      ],
      user_role: [
        "client",
        "seller",
        "store_manager",
        "support",
        "moderator",
        "admin",
        "super_admin",
      ],
    },
  },
} as const
