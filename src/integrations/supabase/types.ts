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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      academy_settings: {
        Row: {
          about_ar: string | null
          about_en: string | null
          about_title_ar: string | null
          about_title_en: string | null
          address_ar: string | null
          address_en: string | null
          banner_ar: string | null
          banner_en: string | null
          building_image_url: string | null
          cta1_ar: string | null
          cta1_en: string | null
          cta2_ar: string | null
          cta2_en: string | null
          email: string | null
          facebook_url: string | null
          faq: NonNullable<Json>
          featured_sub_ar: string | null
          featured_sub_en: string | null
          featured_title_ar: string | null
          featured_title_en: string | null
          footer_ar: string | null
          footer_en: string | null
          gallery: string[]
          hero_desc_ar: string | null
          hero_desc_en: string | null
          hero_image_url: string | null
          hero_title_ar: string | null
          hero_title_en: string | null
          id: number
          instagram_url: string | null
          landline: string | null
          map_url: string | null
          mission_ar: string | null
          mission_en: string | null
          offers_title_ar: string | null
          offers_title_en: string | null
          stat_courses: number | null
          stat_instructors: number | null
          stat_programs: number | null
          stat_students: number | null
          tiktok_url: string | null
          updated_at: string
          values_ar: string[]
          values_en: string[]
          vision_ar: string | null
          vision_en: string | null
          whatsapp: string | null
          why_title_ar: string | null
          why_title_en: string | null
        }
        ComputedFields: never
        Insert: {
          about_ar?: string | null
          about_en?: string | null
          about_title_ar?: string | null
          about_title_en?: string | null
          address_ar?: string | null
          address_en?: string | null
          banner_ar?: string | null
          banner_en?: string | null
          building_image_url?: string | null
          cta1_ar?: string | null
          cta1_en?: string | null
          cta2_ar?: string | null
          cta2_en?: string | null
          email?: string | null
          facebook_url?: string | null
          faq?: NonNullable<Json>
          featured_sub_ar?: string | null
          featured_sub_en?: string | null
          featured_title_ar?: string | null
          featured_title_en?: string | null
          footer_ar?: string | null
          footer_en?: string | null
          gallery?: string[]
          hero_desc_ar?: string | null
          hero_desc_en?: string | null
          hero_image_url?: string | null
          hero_title_ar?: string | null
          hero_title_en?: string | null
          id?: number
          instagram_url?: string | null
          landline?: string | null
          map_url?: string | null
          mission_ar?: string | null
          mission_en?: string | null
          offers_title_ar?: string | null
          offers_title_en?: string | null
          stat_courses?: number | null
          stat_instructors?: number | null
          stat_programs?: number | null
          stat_students?: number | null
          tiktok_url?: string | null
          updated_at?: string
          values_ar?: string[]
          values_en?: string[]
          vision_ar?: string | null
          vision_en?: string | null
          whatsapp?: string | null
          why_title_ar?: string | null
          why_title_en?: string | null
        }
        Update: {
          about_ar?: string | null
          about_en?: string | null
          about_title_ar?: string | null
          about_title_en?: string | null
          address_ar?: string | null
          address_en?: string | null
          banner_ar?: string | null
          banner_en?: string | null
          building_image_url?: string | null
          cta1_ar?: string | null
          cta1_en?: string | null
          cta2_ar?: string | null
          cta2_en?: string | null
          email?: string | null
          facebook_url?: string | null
          faq?: NonNullable<Json>
          featured_sub_ar?: string | null
          featured_sub_en?: string | null
          featured_title_ar?: string | null
          featured_title_en?: string | null
          footer_ar?: string | null
          footer_en?: string | null
          gallery?: string[]
          hero_desc_ar?: string | null
          hero_desc_en?: string | null
          hero_image_url?: string | null
          hero_title_ar?: string | null
          hero_title_en?: string | null
          id?: number
          instagram_url?: string | null
          landline?: string | null
          map_url?: string | null
          mission_ar?: string | null
          mission_en?: string | null
          offers_title_ar?: string | null
          offers_title_en?: string | null
          stat_courses?: number | null
          stat_instructors?: number | null
          stat_programs?: number | null
          stat_students?: number | null
          tiktok_url?: string | null
          updated_at?: string
          values_ar?: string[]
          values_en?: string[]
          vision_ar?: string | null
          vision_en?: string | null
          whatsapp?: string | null
          why_title_ar?: string | null
          why_title_en?: string | null
        }
        Relationships: []
      }
      bookings: {
        Row: {
          age: number | null
          course_id: string | null
          created_at: string
          email: string | null
          governorate: string | null
          id: string
          internal_notes: string | null
          level: string | null
          notes: string | null
          offer_id: string | null
          parent_name: string | null
          payment_status: string
          phone: string
          schedule: string | null
          status: Database["public"]["Enums"]["booking_status"]
          student_name: string
          updated_at: string
          user_id: string | null
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          age?: number | null
          course_id?: string | null
          created_at?: string
          email?: string | null
          governorate?: string | null
          id?: string
          internal_notes?: string | null
          level?: string | null
          notes?: string | null
          offer_id?: string | null
          parent_name?: string | null
          payment_status?: string
          phone: string
          schedule?: string | null
          status?: Database["public"]["Enums"]["booking_status"]
          student_name: string
          updated_at?: string
          user_id?: string | null
          whatsapp?: string | null
        }
        Update: {
          age?: number | null
          course_id?: string | null
          created_at?: string
          email?: string | null
          governorate?: string | null
          id?: string
          internal_notes?: string | null
          level?: string | null
          notes?: string | null
          offer_id?: string | null
          parent_name?: string | null
          payment_status?: string
          phone?: string
          schedule?: string | null
          status?: Database["public"]["Enums"]["booking_status"]
          student_name?: string
          updated_at?: string
          user_id?: string | null
          whatsapp?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bookings_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          created_at: string
          description_ar: string | null
          description_en: string | null
          id: string
          image_url: string | null
          name_ar: string
          name_en: string
          parent_id: string | null
          slug: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description_ar?: string | null
          description_en?: string | null
          id?: string
          image_url?: string | null
          name_ar: string
          name_en: string
          parent_id?: string | null
          slug: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          description_ar?: string | null
          description_en?: string | null
          id?: string
          image_url?: string | null
          name_ar?: string
          name_en?: string
          parent_id?: string | null
          slug?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "categories_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_messages: {
        Row: {
          course: string | null
          created_at: string
          email: string | null
          full_name: string
          id: string
          inquiry_type: string
          is_read: boolean
          message: string
          phone: string
        }
        ComputedFields: never
        Insert: {
          course?: string | null
          created_at?: string
          email?: string | null
          full_name: string
          id?: string
          inquiry_type: string
          is_read?: boolean
          message: string
          phone: string
        }
        Update: {
          course?: string | null
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          inquiry_type?: string
          is_read?: boolean
          message?: string
          phone?: string
        }
        Relationships: []
      }
      courses: {
        Row: {
          accent: string | null
          age_group: string | null
          audience_ar: string | null
          audience_en: string | null
          audiences: string[]
          category_id: string | null
          content_ar: string | null
          content_en: string | null
          created_at: string
          description_ar: string | null
          description_en: string | null
          duration_ar: string | null
          duration_en: string | null
          faq: NonNullable<Json>
          icon: string | null
          id: string
          image_url: string | null
          instructor_ar: string | null
          instructor_en: string | null
          intro_ar: string | null
          intro_en: string | null
          is_active: boolean
          is_featured: boolean
          is_online: boolean
          learn_ar: string[]
          learn_en: string[]
          levels: string[]
          objectives_ar: string[]
          objectives_en: string[]
          packages: NonNullable<Json>
          price: number | null
          promo_price: number | null
          requirements_ar: string | null
          requirements_en: string | null
          sessions: number | null
          short_ar: string | null
          short_en: string | null
          skills_ar: string[]
          skills_en: string[]
          slug: string
          sort_order: number
          title_ar: string
          title_en: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accent?: string | null
          age_group?: string | null
          audience_ar?: string | null
          audience_en?: string | null
          audiences?: string[]
          category_id?: string | null
          content_ar?: string | null
          content_en?: string | null
          created_at?: string
          description_ar?: string | null
          description_en?: string | null
          duration_ar?: string | null
          duration_en?: string | null
          faq?: NonNullable<Json>
          icon?: string | null
          id?: string
          image_url?: string | null
          instructor_ar?: string | null
          instructor_en?: string | null
          intro_ar?: string | null
          intro_en?: string | null
          is_active?: boolean
          is_featured?: boolean
          is_online?: boolean
          learn_ar?: string[]
          learn_en?: string[]
          levels?: string[]
          objectives_ar?: string[]
          objectives_en?: string[]
          packages?: NonNullable<Json>
          price?: number | null
          promo_price?: number | null
          requirements_ar?: string | null
          requirements_en?: string | null
          sessions?: number | null
          short_ar?: string | null
          short_en?: string | null
          skills_ar?: string[]
          skills_en?: string[]
          slug: string
          sort_order?: number
          title_ar: string
          title_en: string
          updated_at?: string
        }
        Update: {
          accent?: string | null
          age_group?: string | null
          audience_ar?: string | null
          audience_en?: string | null
          audiences?: string[]
          category_id?: string | null
          content_ar?: string | null
          content_en?: string | null
          created_at?: string
          description_ar?: string | null
          description_en?: string | null
          duration_ar?: string | null
          duration_en?: string | null
          faq?: NonNullable<Json>
          icon?: string | null
          id?: string
          image_url?: string | null
          instructor_ar?: string | null
          instructor_en?: string | null
          intro_ar?: string | null
          intro_en?: string | null
          is_active?: boolean
          is_featured?: boolean
          is_online?: boolean
          learn_ar?: string[]
          learn_en?: string[]
          levels?: string[]
          objectives_ar?: string[]
          objectives_en?: string[]
          packages?: NonNullable<Json>
          price?: number | null
          promo_price?: number | null
          requirements_ar?: string | null
          requirements_en?: string | null
          sessions?: number | null
          short_ar?: string | null
          short_en?: string | null
          skills_ar?: string[]
          skills_en?: string[]
          slug?: string
          sort_order?: number
          title_ar?: string
          title_en?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "courses_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      favorites: {
        Row: {
          course_id: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          course_id: string
          created_at?: string
          user_id: string
        }
        Update: {
          course_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favorites_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body_ar: string | null
          body_en: string | null
          created_at: string
          id: string
          is_read: boolean
          title_ar: string
          title_en: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body_ar?: string | null
          body_en?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          title_ar: string
          title_en: string
          user_id: string
        }
        Update: {
          body_ar?: string | null
          body_en?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          title_ar?: string
          title_en?: string
          user_id?: string
        }
        Relationships: []
      }
      offers: {
        Row: {
          course_id: string | null
          created_at: string
          description_ar: string | null
          description_en: string | null
          discount_percent: number | null
          discounted_price: number | null
          end_date: string | null
          id: string
          image_url: string | null
          is_active: boolean
          original_price: number | null
          package_ar: string | null
          package_en: string | null
          show_countdown: boolean
          start_date: string | null
          title_ar: string
          title_en: string
        }
        ComputedFields: never
        Insert: {
          course_id?: string | null
          created_at?: string
          description_ar?: string | null
          description_en?: string | null
          discount_percent?: number | null
          discounted_price?: number | null
          end_date?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          original_price?: number | null
          package_ar?: string | null
          package_en?: string | null
          show_countdown?: boolean
          start_date?: string | null
          title_ar: string
          title_en: string
        }
        Update: {
          course_id?: string | null
          created_at?: string
          description_ar?: string | null
          description_en?: string | null
          discount_percent?: number | null
          discounted_price?: number | null
          end_date?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          original_price?: number | null
          package_ar?: string | null
          package_en?: string | null
          show_countdown?: boolean
          start_date?: string | null
          title_ar?: string
          title_en?: string
        }
        Relationships: [
          {
            foreignKeyName: "offers_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          age: number | null
          avatar_url: string | null
          created_at: string
          full_name: string | null
          governorate: string | null
          id: string
          must_change_password: boolean
          phone: string | null
          updated_at: string
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          age?: number | null
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          governorate?: string | null
          id: string
          must_change_password?: boolean
          phone?: string | null
          updated_at?: string
          whatsapp?: string | null
        }
        Update: {
          age?: number | null
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          governorate?: string | null
          id?: string
          must_change_password?: boolean
          phone?: string | null
          updated_at?: string
          whatsapp?: string | null
        }
        Relationships: []
      }
      testimonials: {
        Row: {
          author_name: string
          author_role: string | null
          content: string
          created_at: string
          id: string
          is_approved: boolean
          rating: number
        }
        ComputedFields: never
        Insert: {
          author_name: string
          author_role?: string | null
          content: string
          created_at?: string
          id?: string
          is_approved?: boolean
          rating?: number
        }
        Update: {
          author_name?: string
          author_role?: string | null
          content?: string
          created_at?: string
          id?: string
          is_approved?: boolean
          rating?: number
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
      app_role: "admin" | "student"
      booking_status:
        | "pending"
        | "confirmed"
        | "contacted"
        | "enrolled"
        | "cancelled"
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
      app_role: ["admin", "student"],
      booking_status: [
        "pending",
        "confirmed",
        "contacted",
        "enrolled",
        "cancelled",
      ],
    },
  },
} as const
