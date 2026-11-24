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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      audit_events: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          id: string
          reason: string | null
          resource: string
          result: string
          role: string | null
        }
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          id?: string
          reason?: string | null
          resource: string
          result?: string
          role?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          id?: string
          reason?: string | null
          resource?: string
          result?: string
          role?: string | null
        }
        Relationships: []
      }
      consents: {
        Row: {
          created_at: string
          granted: boolean
          id: string
          kind: string
          student_id: string | null
          user_id: string
          version: string
        }
        Insert: {
          created_at?: string
          granted: boolean
          id?: string
          kind: string
          student_id?: string | null
          user_id: string
          version: string
        }
        Update: {
          created_at?: string
          granted?: boolean
          id?: string
          kind?: string
          student_id?: string | null
          user_id?: string
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "consents_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "student_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      entitlements: {
        Row: {
          id: string
          payment_status: Database["public"]["Enums"]["payment_status"]
          plan: string
          program: Database["public"]["Enums"]["study_program"]
          student_id: string
          subjects: string[]
          updated_at: string
          valid_from: string
          valid_until: string
        }
        Insert: {
          id?: string
          payment_status: Database["public"]["Enums"]["payment_status"]
          plan: string
          program: Database["public"]["Enums"]["study_program"]
          student_id: string
          subjects?: string[]
          updated_at?: string
          valid_from?: string
          valid_until: string
        }
        Update: {
          id?: string
          payment_status?: Database["public"]["Enums"]["payment_status"]
          plan?: string
          program?: Database["public"]["Enums"]["study_program"]
          student_id?: string
          subjects?: string[]
          updated_at?: string
          valid_from?: string
          valid_until?: string
        }
        Relationships: [
          {
            foreignKeyName: "entitlements_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "student_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      guardian_relationships: {
        Row: {
          consent_at: string
          consent_version: string
          created_at: string
          guardian_id: string
          id: string
          revoked_at: string | null
          scope: string[]
          student_id: string
          valid_until: string | null
        }
        Insert: {
          consent_at?: string
          consent_version: string
          created_at?: string
          guardian_id: string
          id?: string
          revoked_at?: string | null
          scope?: string[]
          student_id: string
          valid_until?: string | null
        }
        Update: {
          consent_at?: string
          consent_version?: string
          created_at?: string
          guardian_id?: string
          id?: string
          revoked_at?: string | null
          scope?: string[]
          student_id?: string
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "guardian_relationships_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "student_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      legal_acceptances: {
        Row: {
          accepted: boolean
          country: string
          created_at: string
          document_id: string
          holder: string
          id: string
          purpose: string
          student_id: string | null
          user_id: string
        }
        Insert: {
          accepted: boolean
          country: string
          created_at?: string
          document_id: string
          holder: string
          id?: string
          purpose: string
          student_id?: string | null
          user_id: string
        }
        Update: {
          accepted?: boolean
          country?: string
          created_at?: string
          document_id?: string
          holder?: string
          id?: string
          purpose?: string
          student_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "legal_acceptances_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "legal_documents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "legal_acceptances_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "student_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      legal_documents: {
        Row: {
          acceptance_type: string
          audience: string
          body: string | null
          country: string
          created_at: string
          effective_from: string | null
          id: string
          kind: string
          locale: string
          required: boolean
          status: string
          version: string
        }
        Insert: {
          acceptance_type: string
          audience?: string
          body?: string | null
          country: string
          created_at?: string
          effective_from?: string | null
          id?: string
          kind: string
          locale: string
          required?: boolean
          status?: string
          version: string
        }
        Update: {
          acceptance_type?: string
          audience?: string
          body?: string | null
          country?: string
          created_at?: string
          effective_from?: string | null
          id?: string
          kind?: string
          locale?: string
          required?: boolean
          status?: string
          version?: string
        }
        Relationships: []
      }
      notification_prefs: {
        Row: {
          product_updates: boolean
          transactional: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          product_updates?: boolean
          transactional?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          product_updates?: boolean
          transactional?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          account_type: Database["public"]["Enums"]["account_type"] | null
          country: string | null
          created_at: string
          display_name: string | null
          id: string
          locale: string | null
          onboarded: boolean
          updated_at: string
        }
        Insert: {
          account_type?: Database["public"]["Enums"]["account_type"] | null
          country?: string | null
          created_at?: string
          display_name?: string | null
          id: string
          locale?: string | null
          onboarded?: boolean
          updated_at?: string
        }
        Update: {
          account_type?: Database["public"]["Enums"]["account_type"] | null
          country?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          locale?: string | null
          onboarded?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      student_profiles: {
        Row: {
          birth_date: string | null
          birth_year: number
          country: string
          created_at: string
          created_by: string
          declared_grade: string
          display_name: string
          grade_verified: boolean
          id: string
          is_minor: boolean
          level: Database["public"]["Enums"]["edu_level"]
          locale: string
          owner_user_id: string | null
        }
        Insert: {
          birth_date?: string | null
          birth_year: number
          country: string
          created_at?: string
          created_by: string
          declared_grade: string
          display_name: string
          grade_verified?: boolean
          id?: string
          is_minor: boolean
          level: Database["public"]["Enums"]["edu_level"]
          locale: string
          owner_user_id?: string | null
        }
        Update: {
          birth_date?: string | null
          birth_year?: number
          country?: string
          created_at?: string
          created_by?: string
          declared_grade?: string
          display_name?: string
          grade_verified?: boolean
          id?: string
          is_minor?: boolean
          level?: Database["public"]["Enums"]["edu_level"]
          locale?: string
          owner_user_id?: string | null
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
      add_co_guardian: {
        Args: { _consent_version: string; _email: string; _student: string }
        Returns: undefined
      }
      adult_age: { Args: never; Returns: number }
      age_from_date: { Args: { _d: string }; Returns: number }
      audit: {
        Args: { _action: string; _reason?: string; _resource: string }
        Returns: undefined
      }
      can_access_student: {
        Args: { _student: string; _user: string }
        Returns: boolean
      }
      complete_onboarding: {
        Args: {
          _country: string
          _locale: string
          _name: string
          _type: Database["public"]["Enums"]["account_type"]
        }
        Returns: undefined
      }
      create_minor_student:
        | {
            Args: {
              _birth_date: string
              _consent_version: string
              _country: string
              _grade: string
              _level: Database["public"]["Enums"]["edu_level"]
              _locale: string
              _name: string
            }
            Returns: string
          }
        | {
            Args: {
              _birth_year: number
              _consent_version: string
              _country: string
              _grade: string
              _level: Database["public"]["Enums"]["edu_level"]
              _locale: string
              _name: string
            }
            Returns: string
          }
      create_self_student:
        | {
            Args: {
              _birth_date: string
              _country: string
              _grade: string
              _level: Database["public"]["Enums"]["edu_level"]
              _locale: string
              _name: string
            }
            Returns: string
          }
        | {
            Args: {
              _birth_year: number
              _country: string
              _grade: string
              _level: Database["public"]["Enums"]["edu_level"]
              _locale: string
              _name: string
            }
            Returns: string
          }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      has_subject_entitlement: {
        Args: { _student: string; _subject: string }
        Returns: boolean
      }
      is_active_guardian: {
        Args: { _student: string; _user: string }
        Returns: boolean
      }
      legal_readiness: {
        Args: { _country: string }
        Returns: {
          kind: string
          locale: string
          missing: boolean
        }[]
      }
      record_legal_decision: {
        Args: { _accepted: boolean; _document: string; _student?: string }
        Returns: undefined
      }
      revoke_guardianship: {
        Args: { _reason: string; _student: string }
        Returns: undefined
      }
      sync_majority: { Args: never; Returns: number }
    }
    Enums: {
      account_type: "adult" | "guardian"
      app_role: "owner" | "employee" | "guardian" | "student"
      edu_level: "primaria" | "secundaria" | "universidad"
      payment_status: "active" | "past_due" | "canceled" | "trial"
      study_program: "intensivo" | "intermedio" | "basico"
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
      account_type: ["adult", "guardian"],
      app_role: ["owner", "employee", "guardian", "student"],
      edu_level: ["primaria", "secundaria", "universidad"],
      payment_status: ["active", "past_due", "canceled", "trial"],
      study_program: ["intensivo", "intermedio", "basico"],
    },
  },
} as const
