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
      chat_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          role: string
          session_id: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          role: string
          session_id: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          role?: string
          session_id?: string
          user_id?: string
        }
        Relationships: []
      }
      generated_ads: {
        Row: {
          body: string | null
          brief: Json | null
          created_at: string
          cta: string | null
          headline: string | null
          id: string
          image_prompt: string | null
          image_url: string | null
          is_public: boolean
          like_count: number
          user_id: string
        }
        Insert: {
          body?: string | null
          brief?: Json | null
          created_at?: string
          cta?: string | null
          headline?: string | null
          id?: string
          image_prompt?: string | null
          image_url?: string | null
          is_public?: boolean
          like_count?: number
          user_id: string
        }
        Update: {
          body?: string | null
          brief?: Json | null
          created_at?: string
          cta?: string | null
          headline?: string | null
          id?: string
          image_prompt?: string | null
          image_url?: string | null
          is_public?: boolean
          like_count?: number
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          company_context: Json | null
          company_email: string | null
          company_name: string | null
          created_at: string
          id: string
          industry: Database["public"]["Enums"]["industry_type"] | null
          onboarding_complete: boolean
          updated_at: string
          website_url: string | null
        }
        Insert: {
          avatar_url?: string | null
          company_context?: Json | null
          company_email?: string | null
          company_name?: string | null
          created_at?: string
          id: string
          industry?: Database["public"]["Enums"]["industry_type"] | null
          onboarding_complete?: boolean
          updated_at?: string
          website_url?: string | null
        }
        Update: {
          avatar_url?: string | null
          company_context?: Json | null
          company_email?: string | null
          company_name?: string | null
          created_at?: string
          id?: string
          industry?: Database["public"]["Enums"]["industry_type"] | null
          onboarding_complete?: boolean
          updated_at?: string
          website_url?: string | null
        }
        Relationships: []
      }
      trends: {
        Row: {
          comments: number | null
          created_at: string
          creator: string | null
          description: string | null
          engagement_rate: number | null
          external_id: string
          hashtags: string[] | null
          id: string
          industry: Database["public"]["Enums"]["industry_type"]
          likes: number | null
          platform: string
          raw_payload: Json | null
          scraped_at: string
          shares: number | null
          thumbnail_url: string | null
          title: string
          video_url: string | null
          views: number | null
        }
        Insert: {
          comments?: number | null
          created_at?: string
          creator?: string | null
          description?: string | null
          engagement_rate?: number | null
          external_id: string
          hashtags?: string[] | null
          id?: string
          industry: Database["public"]["Enums"]["industry_type"]
          likes?: number | null
          platform: string
          raw_payload?: Json | null
          scraped_at?: string
          shares?: number | null
          thumbnail_url?: string | null
          title: string
          video_url?: string | null
          views?: number | null
        }
        Update: {
          comments?: number | null
          created_at?: string
          creator?: string | null
          description?: string | null
          engagement_rate?: number | null
          external_id?: string
          hashtags?: string[] | null
          id?: string
          industry?: Database["public"]["Enums"]["industry_type"]
          likes?: number | null
          platform?: string
          raw_payload?: Json | null
          scraped_at?: string
          shares?: number | null
          thumbnail_url?: string | null
          title?: string
          video_url?: string | null
          views?: number | null
        }
        Relationships: []
      }
      trends_cache: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          industry: string
          payload: Json
          platform: string
        }
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          industry: string
          payload: Json
          platform: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          industry?: string
          payload?: Json
          platform?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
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
      app_role: "admin" | "user"
      industry_type:
        | "technology"
        | "consumer_products"
        | "gas_energy"
        | "b2b_saas"
        | "healthcare"
        | "finance"
        | "retail"
        | "media"
        | "education"
        | "other"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      app_role: ["admin", "user"],
      industry_type: [
        "technology",
        "consumer_products",
        "gas_energy",
        "b2b_saas",
        "healthcare",
        "finance",
        "retail",
        "media",
        "education",
        "other",
      ],
    },
  },
} as const
