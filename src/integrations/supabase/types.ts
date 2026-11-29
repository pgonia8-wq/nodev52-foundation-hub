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
      admin_access: {
        Row: {
          enabled: boolean
          label: string
          permissions: string[]
          updated_at: string
          updated_by: string | null
          user_id: string
        }
        Insert: {
          enabled?: boolean
          label?: string
          permissions?: string[]
          updated_at?: string
          updated_by?: string | null
          user_id: string
        }
        Update: {
          enabled?: boolean
          label?: string
          permissions?: string[]
          updated_at?: string
          updated_by?: string | null
          user_id?: string
        }
        Relationships: []
      }
      admin_audit: {
        Row: {
          action: string
          actor_id: string
          created_at: string
          id: string
          reason: string
          resource: string
        }
        Insert: {
          action: string
          actor_id: string
          created_at?: string
          id?: string
          reason?: string
          resource: string
        }
        Update: {
          action?: string
          actor_id?: string
          created_at?: string
          id?: string
          reason?: string
          resource?: string
        }
        Relationships: []
      }
      admin_provider_config: {
        Row: {
          api_version: string | null
          base_url: string | null
          deployment: string | null
          enabled: boolean
          kind: string
          provider: string
          teacher_model: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          api_version?: string | null
          base_url?: string | null
          deployment?: string | null
          enabled?: boolean
          kind?: string
          provider?: string
          teacher_model?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          api_version?: string | null
          base_url?: string | null
          deployment?: string | null
          enabled?: boolean
          kind?: string
          provider?: string
          teacher_model?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      admin_review_requests: {
        Row: {
          created_at: string
          decided_at: string | null
          decided_by: string | null
          decision_note: string | null
          id: string
          kind: string
          reason: string
          requested_by: string
          resource: string
          status: string
        }
        Insert: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          id?: string
          kind: string
          reason: string
          requested_by: string
          resource: string
          status?: string
        }
        Update: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          decision_note?: string | null
          id?: string
          kind?: string
          reason?: string
          requested_by?: string
          resource?: string
          status?: string
        }
        Relationships: []
      }
      ai_classrooms: {
        Row: {
          created_at: string
          id: string
          student_id: string
          subject_stable_key: string
        }
        Insert: {
          created_at?: string
          id?: string
          student_id: string
          subject_stable_key: string
        }
        Update: {
          created_at?: string
          id?: string
          student_id?: string
          subject_stable_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_classrooms_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "student_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_provider_keys: {
        Row: {
          ciphertext: string
          provider_id: string
          updated_at: string
        }
        Insert: {
          ciphertext: string
          provider_id: string
          updated_at?: string
        }
        Update: {
          ciphertext?: string
          provider_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_provider_keys_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: true
            referencedRelation: "ai_providers"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_provider_state: {
        Row: {
          blocked_at: string | null
          blocked_message: string | null
          blocked_status: number | null
          blocked_type: string | null
          provider: string
          updated_at: string
        }
        Insert: {
          blocked_at?: string | null
          blocked_message?: string | null
          blocked_status?: number | null
          blocked_type?: string | null
          provider: string
          updated_at?: string
        }
        Update: {
          blocked_at?: string | null
          blocked_message?: string | null
          blocked_status?: number | null
          blocked_type?: string | null
          provider?: string
          updated_at?: string
        }
        Relationships: []
      }
      ai_providers: {
        Row: {
          api_version: string | null
          base_url: string | null
          created_at: string
          deployment: string | null
          enabled: boolean
          id: string
          is_default: boolean
          kind: string
          model: string
          name: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          api_version?: string | null
          base_url?: string | null
          created_at?: string
          deployment?: string | null
          enabled?: boolean
          id?: string
          is_default?: boolean
          kind: string
          model: string
          name: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          api_version?: string | null
          base_url?: string | null
          created_at?: string
          deployment?: string | null
          enabled?: boolean
          id?: string
          is_default?: boolean
          kind?: string
          model?: string
          name?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      ai_request_log: {
        Row: {
          created_at: string
          error_code: string | null
          id: string
          input_tokens: number | null
          latency_ms: number | null
          model: string
          output_tokens: number | null
          provider: string
          run_id: string | null
          session_id: string
          status: string
          user_id: string
        }
        Insert: {
          created_at?: string
          error_code?: string | null
          id?: string
          input_tokens?: number | null
          latency_ms?: number | null
          model: string
          output_tokens?: number | null
          provider: string
          run_id?: string | null
          session_id: string
          status: string
          user_id: string
        }
        Update: {
          created_at?: string
          error_code?: string | null
          id?: string
          input_tokens?: number | null
          latency_ms?: number | null
          model?: string
          output_tokens?: number | null
          provider?: string
          run_id?: string | null
          session_id?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_request_log_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "ai_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_sessions: {
        Row: {
          access_mode: string
          classroom_id: string
          created_at: string
          id: string
          opened_by: string
        }
        Insert: {
          access_mode: string
          classroom_id: string
          created_at?: string
          id?: string
          opened_by: string
        }
        Update: {
          access_mode?: string
          classroom_id?: string
          created_at?: string
          id?: string
          opened_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_sessions_classroom_id_fkey"
            columns: ["classroom_id"]
            isOneToOne: false
            referencedRelation: "ai_classrooms"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_teacher_agents: {
        Row: {
          created_at: string
          enabled: boolean
          id: string
          instructions: string
          model: string | null
          name: string
          persona: string
          provider_id: string | null
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          created_at?: string
          enabled?: boolean
          id?: string
          instructions?: string
          model?: string | null
          name: string
          persona?: string
          provider_id?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          enabled?: boolean
          id?: string
          instructions?: string
          model?: string | null
          name?: string
          persona?: string
          provider_id?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_teacher_agents_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "ai_providers"
            referencedColumns: ["id"]
          },
        ]
      }
      ai_teacher_assignments: {
        Row: {
          agent_id: string
          country: string | null
          created_at: string
          created_by: string | null
          id: string
          level: Database["public"]["Enums"]["edu_level"] | null
          priority: number
          subject_stable_key: string | null
        }
        Insert: {
          agent_id: string
          country?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          level?: Database["public"]["Enums"]["edu_level"] | null
          priority?: number
          subject_stable_key?: string | null
        }
        Update: {
          agent_id?: string
          country?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          level?: Database["public"]["Enums"]["edu_level"] | null
          priority?: number
          subject_stable_key?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ai_teacher_assignments_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "ai_teacher_agents"
            referencedColumns: ["id"]
          },
        ]
      }
      assessment_evidence: {
        Row: {
          aid_marked_by: string | null
          aid_source: string | null
          aided: boolean
          assessment_id: string
          attempts: number
          competency: string
          created_at: string
          delayed_days: number
          difficulty: number | null
          id: string
          kind: string
          modality: string
          novel: boolean
          score: number
          student_id: string
        }
        Insert: {
          aid_marked_by?: string | null
          aid_source?: string | null
          aided?: boolean
          assessment_id: string
          attempts?: number
          competency: string
          created_at?: string
          delayed_days?: number
          difficulty?: number | null
          id?: string
          kind: string
          modality?: string
          novel?: boolean
          score: number
          student_id: string
        }
        Update: {
          aid_marked_by?: string | null
          aid_source?: string | null
          aided?: boolean
          assessment_id?: string
          attempts?: number
          competency?: string
          created_at?: string
          delayed_days?: number
          difficulty?: number | null
          id?: string
          kind?: string
          modality?: string
          novel?: boolean
          score?: number
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "assessment_evidence_assessment_id_fkey"
            columns: ["assessment_id"]
            isOneToOne: false
            referencedRelation: "assessments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assessment_evidence_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "student_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      assessment_rubrics: {
        Row: {
          approved_at: string | null
          created_at: string
          params: Json
          status: string
          version: string
        }
        Insert: {
          approved_at?: string | null
          created_at?: string
          params: Json
          status?: string
          version: string
        }
        Update: {
          approved_at?: string | null
          created_at?: string
          params?: Json
          status?: string
          version?: string
        }
        Relationships: []
      }
      assessments: {
        Row: {
          answer_key: Json | null
          created_at: string
          grader_agreement: number | null
          hints: Json
          id: string
          instrument: Json | null
          kind: string
          mandatory: boolean
          period_start: string
          result: Json | null
          rubric_version: string
          scored_at: string | null
          status: string
          student_id: string
          subject_stable_key: string
          target_grade: number | null
        }
        Insert: {
          answer_key?: Json | null
          created_at?: string
          grader_agreement?: number | null
          hints?: Json
          id?: string
          instrument?: Json | null
          kind: string
          mandatory?: boolean
          period_start?: string
          result?: Json | null
          rubric_version: string
          scored_at?: string | null
          status?: string
          student_id: string
          subject_stable_key: string
          target_grade?: number | null
        }
        Update: {
          answer_key?: Json | null
          created_at?: string
          grader_agreement?: number | null
          hints?: Json
          id?: string
          instrument?: Json | null
          kind?: string
          mandatory?: boolean
          period_start?: string
          result?: Json | null
          rubric_version?: string
          scored_at?: string | null
          status?: string
          student_id?: string
          subject_stable_key?: string
          target_grade?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "assessments_rubric_version_fkey"
            columns: ["rubric_version"]
            isOneToOne: false
            referencedRelation: "assessment_rubrics"
            referencedColumns: ["version"]
          },
          {
            foreignKeyName: "assessments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "student_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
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
      checkout_orders: {
        Row: {
          manual_instructions: string | null
          country: string
          created_at: string
          created_by: string
          currency: string
          id: string
          lines: Json
          paid_at: string | null
          program_code: string
          provider_id: string | null
          provider_kind: string
          provider_mode: string
          provider_payment_id: string | null
          provider_ref: string | null
          status: string
          student_id: string
          total_minor: number
        }
        Insert: {
          manual_instructions?: string | null
          country: string
          created_at?: string
          created_by: string
          currency: string
          id?: string
          lines: Json
          paid_at?: string | null
          program_code: string
          provider_id?: string | null
          provider_kind: string
          provider_mode: string
          provider_payment_id?: string | null
          provider_ref?: string | null
          status?: string
          student_id: string
          total_minor: number
        }
        Update: {
          manual_instructions?: string | null
          country?: string
          created_at?: string
          created_by?: string
          currency?: string
          id?: string
          lines?: Json
          paid_at?: string | null
          program_code?: string
          provider_id?: string | null
          provider_kind?: string
          provider_mode?: string
          provider_payment_id?: string | null
          provider_ref?: string | null
          status?: string
          student_id?: string
          total_minor?: number
        }
        Relationships: [
          {
            foreignKeyName: "checkout_orders_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "payment_providers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "checkout_orders_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "student_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      commercial_addon_prices: {
        Row: {
          amount_minor: number
          country: string
          created_at: string
          created_by: string | null
          currency: string
          id: string
          program_code: string
        }
        Insert: {
          amount_minor: number
          country: string
          created_at?: string
          created_by?: string | null
          currency: string
          id?: string
          program_code: string
        }
        Update: {
          amount_minor?: number
          country?: string
          created_at?: string
          created_by?: string | null
          currency?: string
          id?: string
          program_code?: string
        }
        Relationships: []
      }
      commercial_bundle_settings: {
        Row: {
          id: number
          included_by_program: Json
          included_subjects: number
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          id?: number
          included_by_program?: Json
          included_subjects?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: number
          included_by_program?: Json
          included_subjects?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      commercial_tariffs: {
        Row: {
          amount_minor: number
          available: boolean
          country: string
          created_at: string
          created_by: string | null
          currency: string
          effective_at: string
          id: string
          program_code: string
          published_at: string | null
          published_by: string | null
          status: string
        }
        Insert: {
          amount_minor: number
          available?: boolean
          country: string
          created_at?: string
          created_by?: string | null
          currency: string
          effective_at?: string
          id?: string
          program_code: string
          published_at?: string | null
          published_by?: string | null
          status?: string
        }
        Update: {
          amount_minor?: number
          available?: boolean
          country?: string
          created_at?: string
          created_by?: string | null
          currency?: string
          effective_at?: string
          id?: string
          program_code?: string
          published_at?: string | null
          published_by?: string | null
          status?: string
        }
        Relationships: []
      }
      competencies: {
        Row: {
          description: string
          id: string
          stable_key: string
          subject_id: string
        }
        Insert: {
          description: string
          id?: string
          stable_key: string
          subject_id: string
        }
        Update: {
          description?: string
          id?: string
          stable_key?: string
          subject_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "competencies_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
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
      content_sources: {
        Row: {
          country: string | null
          created_at: string
          id: string
          is_official: boolean
          level: Database["public"]["Enums"]["edu_level"] | null
          license: string
          publisher: string | null
          retrieved_at: string
          reviewed_at: string | null
          title: string
          url: string | null
        }
        Insert: {
          country?: string | null
          created_at?: string
          id?: string
          is_official?: boolean
          level?: Database["public"]["Enums"]["edu_level"] | null
          license: string
          publisher?: string | null
          retrieved_at: string
          reviewed_at?: string | null
          title: string
          url?: string | null
        }
        Update: {
          country?: string | null
          created_at?: string
          id?: string
          is_official?: boolean
          level?: Database["public"]["Enums"]["edu_level"] | null
          license?: string
          publisher?: string | null
          retrieved_at?: string
          reviewed_at?: string | null
          title?: string
          url?: string | null
        }
        Relationships: []
      }
      curriculum_packages: {
        Row: {
          code: string
          country: string | null
          created_at: string
          id: string
          locale: string
          scope: string
          status: Database["public"]["Enums"]["editorial_status"]
          version: string
        }
        Insert: {
          code: string
          country?: string | null
          created_at?: string
          id?: string
          locale: string
          scope: string
          status?: Database["public"]["Enums"]["editorial_status"]
          version: string
        }
        Update: {
          code?: string
          country?: string | null
          created_at?: string
          id?: string
          locale?: string
          scope?: string
          status?: Database["public"]["Enums"]["editorial_status"]
          version?: string
        }
        Relationships: []
      }
      editorial_events: {
        Row: {
          actor_id: string | null
          created_at: string
          entity: string
          entity_id: string
          from_status: Database["public"]["Enums"]["editorial_status"] | null
          id: string
          note: string | null
          to_status: Database["public"]["Enums"]["editorial_status"]
        }
        Insert: {
          actor_id?: string | null
          created_at?: string
          entity: string
          entity_id: string
          from_status?: Database["public"]["Enums"]["editorial_status"] | null
          id?: string
          note?: string | null
          to_status: Database["public"]["Enums"]["editorial_status"]
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          entity?: string
          entity_id?: string
          from_status?: Database["public"]["Enums"]["editorial_status"] | null
          id?: string
          note?: string | null
          to_status?: Database["public"]["Enums"]["editorial_status"]
        }
        Relationships: []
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
      learning_objectives: {
        Row: {
          competency_id: string | null
          description: string
          id: string
          unit_id: string
        }
        Insert: {
          competency_id?: string | null
          description: string
          id?: string
          unit_id: string
        }
        Update: {
          competency_id?: string | null
          description?: string
          id?: string
          unit_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "learning_objectives_competency_id_fkey"
            columns: ["competency_id"]
            isOneToOne: false
            referencedRelation: "competencies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "learning_objectives_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "subject_units"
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
      payment_provider_keys: {
        Row: {
          ciphertext: string
          provider_id: string
          updated_at: string
        }
        Insert: {
          ciphertext: string
          provider_id: string
          updated_at?: string
        }
        Update: {
          ciphertext?: string
          provider_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_provider_keys_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: true
            referencedRelation: "payment_providers"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_providers: {
        Row: {
          countries: string[]
          created_at: string
          created_by: string | null
          enabled: boolean
          id: string
          instructions: string | null
          is_default: boolean
          kind: string
          mode: string
          name: string
          updated_at: string
        }
        Insert: {
          countries?: string[]
          created_at?: string
          created_by?: string | null
          enabled?: boolean
          id?: string
          instructions?: string | null
          is_default?: boolean
          kind: string
          mode?: string
          name: string
          updated_at?: string
        }
        Update: {
          countries?: string[]
          created_at?: string
          created_by?: string | null
          enabled?: boolean
          id?: string
          instructions?: string | null
          is_default?: boolean
          kind?: string
          mode?: string
          name?: string
          updated_at?: string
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
      program_subjects: {
        Row: {
          position: number
          program_id: string
          stage: string
          subject_id: string
        }
        Insert: {
          position: number
          program_id: string
          stage: string
          subject_id: string
        }
        Update: {
          position?: number
          program_id?: string
          stage?: string
          subject_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "program_subjects_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "program_subjects_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      programs: {
        Row: {
          created_at: string
          id: string
          kind: string
          map_complete: boolean
          map_reviewed: boolean
          name: string
          purpose: string | null
          rmdr_ref: string | null
          special_limits: string | null
          stable_key: string
          status: Database["public"]["Enums"]["editorial_status"]
        }
        Insert: {
          created_at?: string
          id?: string
          kind: string
          map_complete?: boolean
          map_reviewed?: boolean
          name: string
          purpose?: string | null
          rmdr_ref?: string | null
          special_limits?: string | null
          stable_key: string
          status?: Database["public"]["Enums"]["editorial_status"]
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          map_complete?: boolean
          map_reviewed?: boolean
          name?: string
          purpose?: string | null
          rmdr_ref?: string | null
          special_limits?: string | null
          stable_key?: string
          status?: Database["public"]["Enums"]["editorial_status"]
        }
        Relationships: []
      }
      safety_signal_events: {
        Row: {
          actor: string
          created_at: string
          from_stage: string
          id: string
          note: string
          signal_id: string
          to_stage: string
        }
        Insert: {
          actor: string
          created_at?: string
          from_stage: string
          id?: string
          note: string
          signal_id: string
          to_stage: string
        }
        Update: {
          actor?: string
          created_at?: string
          from_stage?: string
          id?: string
          note?: string
          signal_id?: string
          to_stage?: string
        }
        Relationships: [
          {
            foreignKeyName: "safety_signal_events_signal_id_fkey"
            columns: ["signal_id"]
            isOneToOne: false
            referencedRelation: "safety_signals"
            referencedColumns: ["id"]
          },
        ]
      }
      safety_signals: {
        Row: {
          ai_analysis: string
          classroom_id: string
          created_at: string
          evidence_excerpt: string | null
          id: string
          kind: string
          policy_version: string | null
          priority: string
          request_id: string | null
          session_id: string
          stage: string
        }
        Insert: {
          ai_analysis: string
          classroom_id: string
          created_at?: string
          evidence_excerpt?: string | null
          id?: string
          kind: string
          policy_version?: string | null
          priority?: string
          request_id?: string | null
          session_id: string
          stage?: string
        }
        Update: {
          ai_analysis?: string
          classroom_id?: string
          created_at?: string
          evidence_excerpt?: string | null
          id?: string
          kind?: string
          policy_version?: string | null
          priority?: string
          request_id?: string | null
          session_id?: string
          stage?: string
        }
        Relationships: [
          {
            foreignKeyName: "safety_signals_classroom_id_fkey"
            columns: ["classroom_id"]
            isOneToOne: false
            referencedRelation: "ai_classrooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "safety_signals_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "ai_request_log"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "safety_signals_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "ai_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      student_notices: {
        Row: {
          created_at: string
          email_status: string
          id: string
          kind: string
          read_at: string | null
          recipient_id: string
          report_id: string | null
          signal_id: string | null
          student_id: string
        }
        Insert: {
          created_at?: string
          email_status?: string
          id?: string
          kind: string
          read_at?: string | null
          recipient_id: string
          report_id?: string | null
          signal_id?: string | null
          student_id: string
        }
        Update: {
          created_at?: string
          email_status?: string
          id?: string
          kind?: string
          read_at?: string | null
          recipient_id?: string
          report_id?: string | null
          signal_id?: string | null
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_notices_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "student_workday_reports"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_notices_signal_id_fkey"
            columns: ["signal_id"]
            isOneToOne: false
            referencedRelation: "safety_signals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_notices_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "student_profiles"
            referencedColumns: ["id"]
          },
        ]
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
      student_study_plans: {
        Row: {
          choice: Json
          student_id: string
          subject_stable_key: string
          updated_at: string
          updated_by: string
        }
        Insert: {
          choice: Json
          student_id: string
          subject_stable_key: string
          updated_at?: string
          updated_by: string
        }
        Update: {
          choice?: Json
          student_id?: string
          subject_stable_key?: string
          updated_at?: string
          updated_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_study_plans_student_id_subject_stable_key_fkey"
            columns: ["student_id", "subject_stable_key"]
            isOneToOne: true
            referencedRelation: "subject_enrollments"
            referencedColumns: ["student_id", "subject_stable_key"]
          },
        ]
      }
      student_workday_reports: {
        Row: {
          closed_at: string
          closed_by: string
          id: string
          session_count: number
          student_id: string
          subjects: string[]
          timezone: string
          work_date: string
        }
        Insert: {
          closed_at?: string
          closed_by: string
          id?: string
          session_count: number
          student_id: string
          subjects: string[]
          timezone: string
          work_date: string
        }
        Update: {
          closed_at?: string
          closed_by?: string
          id?: string
          session_count?: number
          student_id?: string
          subjects?: string[]
          timezone?: string
          work_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_workday_reports_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "student_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      subject_aliases: {
        Row: {
          alias: string
          country: string
          id: string
          locale: string
          origin: string
          subject_stable_key: string
          version: number
        }
        Insert: {
          alias: string
          country: string
          id?: string
          locale: string
          origin?: string
          subject_stable_key: string
          version?: number
        }
        Update: {
          alias?: string
          country?: string
          id?: string
          locale?: string
          origin?: string
          subject_stable_key?: string
          version?: number
        }
        Relationships: []
      }
      subject_contracts: {
        Row: {
          created_at: string
          fields: Json
          id: string
          source_id: string | null
          status: Database["public"]["Enums"]["editorial_status"]
          subject_stable_key: string
          version: number
        }
        Insert: {
          created_at?: string
          fields?: Json
          id?: string
          source_id?: string | null
          status?: Database["public"]["Enums"]["editorial_status"]
          subject_stable_key: string
          version?: number
        }
        Update: {
          created_at?: string
          fields?: Json
          id?: string
          source_id?: string | null
          status?: Database["public"]["Enums"]["editorial_status"]
          subject_stable_key?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "subject_contracts_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "content_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      subject_enrollments: {
        Row: {
          selected_at: string
          selected_by: string
          student_id: string
          subject_stable_key: string
        }
        Insert: {
          selected_at?: string
          selected_by: string
          student_id: string
          subject_stable_key: string
        }
        Update: {
          selected_at?: string
          selected_by?: string
          student_id?: string
          subject_stable_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "subject_enrollments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "student_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      subject_prerequisites: {
        Row: {
          requires_subject_id: string
          subject_id: string
        }
        Insert: {
          requires_subject_id: string
          subject_id: string
        }
        Update: {
          requires_subject_id?: string
          subject_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subject_prerequisites_requires_subject_id_fkey"
            columns: ["requires_subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subject_prerequisites_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      subject_scope_config: {
        Row: {
          external_practice_competencies: string | null
          modalities: string[]
          requires_warning: boolean
          review_status: string
          subject_id: string
          supervision_requirements: string | null
          updated_at: string
          updated_by: string | null
          warning_text: string | null
        }
        Insert: {
          external_practice_competencies?: string | null
          modalities?: string[]
          requires_warning?: boolean
          review_status?: string
          subject_id: string
          supervision_requirements?: string | null
          updated_at?: string
          updated_by?: string | null
          warning_text?: string | null
        }
        Update: {
          external_practice_competencies?: string | null
          modalities?: string[]
          requires_warning?: boolean
          review_status?: string
          subject_id?: string
          supervision_requirements?: string | null
          updated_at?: string
          updated_by?: string | null
          warning_text?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "subject_scope_config_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: true
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      subject_scope_events: {
        Row: {
          actor_id: string | null
          after: Json | null
          before: Json | null
          created_at: string
          id: string
          subject_id: string
        }
        Insert: {
          actor_id?: string | null
          after?: Json | null
          before?: Json | null
          created_at?: string
          id?: string
          subject_id: string
        }
        Update: {
          actor_id?: string | null
          after?: Json | null
          before?: Json | null
          created_at?: string
          id?: string
          subject_id?: string
        }
        Relationships: []
      }
      subject_source_references: {
        Row: {
          country: string | null
          source_id: string
          subject_id: string
        }
        Insert: {
          country?: string | null
          source_id: string
          subject_id: string
        }
        Update: {
          country?: string | null
          source_id?: string
          subject_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subject_source_references_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "content_sources"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subject_source_references_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      subject_units: {
        Row: {
          id: string
          name: string
          position: number
          subject_id: string
        }
        Insert: {
          id?: string
          name: string
          position: number
          subject_id: string
        }
        Update: {
          id?: string
          name?: string
          position?: number
          subject_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subject_units_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      subjects: {
        Row: {
          created_at: string
          grade: string | null
          id: string
          level: Database["public"]["Enums"]["edu_level"]
          name: string
          package_id: string | null
          practice_mode: string
          program_id: string | null
          source_id: string | null
          stable_key: string
          status: Database["public"]["Enums"]["editorial_status"]
          version: number
        }
        Insert: {
          created_at?: string
          grade?: string | null
          id?: string
          level: Database["public"]["Enums"]["edu_level"]
          name: string
          package_id?: string | null
          practice_mode?: string
          program_id?: string | null
          source_id?: string | null
          stable_key: string
          status?: Database["public"]["Enums"]["editorial_status"]
          version?: number
        }
        Update: {
          created_at?: string
          grade?: string | null
          id?: string
          level?: Database["public"]["Enums"]["edu_level"]
          name?: string
          package_id?: string | null
          practice_mode?: string
          program_id?: string | null
          source_id?: string | null
          stable_key?: string
          status?: Database["public"]["Enums"]["editorial_status"]
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "subjects_package_id_fkey"
            columns: ["package_id"]
            isOneToOne: false
            referencedRelation: "curriculum_packages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subjects_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subjects_source_id_fkey"
            columns: ["source_id"]
            isOneToOne: false
            referencedRelation: "content_sources"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_contracts: {
        Row: {
          accepted_amount_minor: number
          accepted_at: string
          accepted_by: string
          country: string
          currency: string
          id: string
          period_end: string | null
          period_start: string | null
          provider: string
          provider_subscription_id: string
          status: string
          student_id: string
          subject_stable_key: string
          tariff_id: string
        }
        Insert: {
          accepted_amount_minor: number
          accepted_at: string
          accepted_by: string
          country: string
          currency: string
          id?: string
          period_end?: string | null
          period_start?: string | null
          provider: string
          provider_subscription_id: string
          status: string
          student_id: string
          subject_stable_key: string
          tariff_id: string
        }
        Update: {
          accepted_amount_minor?: number
          accepted_at?: string
          accepted_by?: string
          country?: string
          currency?: string
          id?: string
          period_end?: string | null
          period_start?: string | null
          provider?: string
          provider_subscription_id?: string
          status?: string
          student_id?: string
          subject_stable_key?: string
          tariff_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscription_contracts_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "student_profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscription_contracts_tariff_id_fkey"
            columns: ["tariff_id"]
            isOneToOne: false
            referencedRelation: "commercial_tariffs"
            referencedColumns: ["id"]
          },
        ]
      }
      superuser_access: {
        Row: {
          created_at: string
          granted_by: string | null
          reason: string
          user_id: string
        }
        Insert: {
          created_at?: string
          granted_by?: string | null
          reason: string
          user_id: string
        }
        Update: {
          created_at?: string
          granted_by?: string | null
          reason?: string
          user_id?: string
        }
        Relationships: []
      }
      sync_checkpoints: {
        Row: {
          created_at: string
          device_id: string
          id: string
          payload_hash: string
          scope: string
          seq: number
          student_id: string
        }
        Insert: {
          created_at?: string
          device_id: string
          id?: string
          payload_hash: string
          scope: string
          seq: number
          student_id: string
        }
        Update: {
          created_at?: string
          device_id?: string
          id?: string
          payload_hash?: string
          scope?: string
          seq?: number
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sync_checkpoints_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "student_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      sync_devices: {
        Row: {
          created_at: string
          device_id: string
          id: string
          label: string
          registered_by: string
          revoked_at: string | null
          revoked_by: string | null
          student_id: string
        }
        Insert: {
          created_at?: string
          device_id: string
          id?: string
          label?: string
          registered_by?: string
          revoked_at?: string | null
          revoked_by?: string | null
          student_id: string
        }
        Update: {
          created_at?: string
          device_id?: string
          id?: string
          label?: string
          registered_by?: string
          revoked_at?: string | null
          revoked_by?: string | null
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sync_devices_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "student_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      tariff_changes: {
        Row: {
          action: string
          actor_id: string | null
          country: string
          currency: string
          effective_at: string
          id: string
          new_amount_minor: number
          previous_amount_minor: number | null
          program_code: string
          recorded_at: string
          tariff_id: string
        }
        Insert: {
          action: string
          actor_id?: string | null
          country: string
          currency: string
          effective_at: string
          id?: string
          new_amount_minor: number
          previous_amount_minor?: number | null
          program_code: string
          recorded_at?: string
          tariff_id: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          country?: string
          currency?: string
          effective_at?: string
          id?: string
          new_amount_minor?: number
          previous_amount_minor?: number | null
          program_code?: string
          recorded_at?: string
          tariff_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tariff_changes_tariff_id_fkey"
            columns: ["tariff_id"]
            isOneToOne: false
            referencedRelation: "commercial_tariffs"
            referencedColumns: ["id"]
          },
        ]
      }
      term_variants: {
        Row: {
          country: string
          id: string
          label: string
          locale: string
          term_key: string
        }
        Insert: {
          country: string
          id?: string
          label: string
          locale: string
          term_key: string
        }
        Update: {
          country?: string
          id?: string
          label?: string
          locale?: string
          term_key?: string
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
      adult_handoff_issue: { Args: { _student: string; _candidate: string; _case: string }; Returns: undefined }
      adult_handoff_accept: { Args: { _student: string }; Returns: undefined }
      adult_report_permission: { Args: { _student: string; _recipient: string; _allow: boolean }; Returns: undefined }
      adult_shared_reports: { Args: Record<never,never>; Returns: {student_id:string;work_date:string;session_count:number;subjects:string[]}[] }
      adult_my_permissions: { Args: Record<never,never>; Returns: {student_id:string;recipient:string;until_at:string}[] }
      academic_link_source: {
        Args: {
          _country: string
          _linked: boolean
          _source: string
          _subject: string
        }
        Returns: undefined
      }
      academic_new_version: {
        Args: { _id: string; _name: string; _note: string }
        Returns: string
      }
      academic_reference_form: { Args: { _fields: Json }; Returns: undefined }
      academic_save_alias: {
        Args: {
          _country: string
          _label: string
          _locale: string
          _subject: string
        }
        Returns: undefined
      }
      academic_save_source: {
        Args: {
          _country: string
          _id: string
          _license: string
          _publisher: string
          _retrieved: string
          _reviewed: string
          _title: string
          _url: string
        }
        Returns: string
      }
      academic_source_form: { Args: { _fields: Json }; Returns: string }
      academic_transition: {
        Args: {
          _id: string
          _note: string
          _status: Database["public"]["Enums"]["editorial_status"]
        }
        Returns: undefined
      }
      add_co_guardian: {
        Args: { _consent_version: string; _email: string; _student: string }
        Returns: undefined
      }
      addon_price_current: {
        Args: { _country: string }
        Returns: {
          amount_minor: number
          country: string
          created_at: string
          created_by: string | null
          currency: string
          id: string
          program_code: string
        }[]
        SetofOptions: {
          from: "*"
          to: "commercial_addon_prices"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      addon_price_save: {
        Args: {
          _amount: number
          _country: string
          _program: string
          _reason: string
        }
        Returns: string
      }
      admin_ai_provider_delete: {
        Args: { _id: string; _reason: string }
        Returns: undefined
      }
      admin_ai_provider_save: {
        Args: {
          _api_version: string
          _base_url: string
          _deployment: string
          _enabled: boolean
          _id: string
          _is_default: boolean
          _kind: string
          _model: string
          _name: string
          _reason: string
        }
        Returns: string
      }
      admin_can: { Args: { _permission: string }; Returns: boolean }
      admin_decide: {
        Args: { _approved: boolean; _id: string; _note: string }
        Returns: undefined
      }
      admin_device_revoke: {
        Args: { _id: string; _reason: string }
        Returns: undefined
      }
      admin_export: { Args: { _request: string }; Returns: Json }
      admin_identity: { Args: never; Returns: Json }
      admin_payment_provider_delete: {
        Args: { _id: string; _reason: string }
        Returns: undefined
      }
      manual_order: { Args: { _student: string; _provider: string; _subjects: string[]; _program: string }; Returns: string }
      settle_provider_payment: { Args: { _order: string; _provider: string; _mode: string; _kind: string; _currency: string; _amount: number; _receipt: string }; Returns: string }
      admin_payment_provider_save: {
        Args: {
          _countries: string[]
          _enabled: boolean
          _id: string
          _instructions?: string
          _is_default: boolean
          _kind: string
          _mode: string
          _name: string
          _reason: string
        }
        Returns: string
      }
      admin_provider_configure: {
        Args: {
          _api_version: string
          _base_url: string
          _deployment: string
          _enabled: boolean
          _kind: string
          _model: string
          _reason: string
        }
        Returns: undefined
      }
      admin_provider_save: {
        Args: { _enabled: boolean; _model: string; _reason: string }
        Returns: undefined
      }
      admin_read: {
        Args: { _offset?: number; _search?: string; _section: string }
        Returns: Json
      }
      admin_request: {
        Args: { _kind: string; _reason: string; _resource: string }
        Returns: string
      }
      admin_require: { Args: { _permission: string }; Returns: undefined }
      admin_revoke_staff: {
        Args: { _reason: string; _user: string }
        Returns: undefined
      }
      admin_staff_save: {
        Args: {
          _email: string
          _enabled: boolean
          _permissions: string[]
          _reason: string
        }
        Returns: undefined
      }
      admin_teacher_assign: {
        Args: {
          _agent: string
          _country: string
          _level: Database["public"]["Enums"]["edu_level"]
          _priority: number
          _reason: string
          _subject: string
        }
        Returns: string
      }
      admin_teacher_save: {
        Args: {
          _enabled: boolean
          _id: string
          _instructions: string
          _model: string
          _name: string
          _persona: string
          _reason: string
        }
        Returns: string
      }
      admin_teacher_set_provider: {
        Args: {
          _agent: string
          _model: string
          _provider: string
          _reason: string
        }
        Returns: undefined
      }
      admin_teacher_unassign: {
        Args: { _id: string; _reason: string }
        Returns: undefined
      }
      adult_age: { Args: never; Returns: number }
      age_from_date: { Args: { _d: string }; Returns: number }
      ai_provider_resume: { Args: never; Returns: undefined }
      ai_session: {
        Args: { _session?: string; _student: string; _subject: string }
        Returns: Json
      }
      audit: {
        Args: { _action: string; _reason?: string; _resource: string }
        Returns: undefined
      }
      bundle_program_save: {
        Args: { _included: number; _program: string; _reason: string }
        Returns: undefined
      }
      bundle_settings_save: {
        Args: { _included: number; _reason: string }
        Returns: undefined
      }
      can_access_student: {
        Args: { _student: string; _user: string }
        Returns: boolean
      }
      close_student_workday: {
        Args: { _student: string; _timezone: string }
        Returns: Json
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
      is_superuser: { Args: { _user: string }; Returns: boolean }
      legal_readiness: {
        Args: { _country: string }
        Returns: {
          kind: string
          locale: string
          missing: boolean
        }[]
      }
      payment_options: {
        Args: { _country: string }
        Returns: {
          id: string
          kind: string
          mode: string
          name: string
        }[]
      }
      record_legal_decision: {
        Args: { _accepted: boolean; _document: string; _student?: string }
        Returns: undefined
      }
      require_academic_editor: { Args: never; Returns: undefined }
      revoke_guardianship: {
        Args: { _reason: string; _student: string }
        Returns: undefined
      }
      safety_review: {
        Args: { _id: string; _note: string; _stage: string }
        Returns: undefined
      }
      select_student_subject: {
        Args: { _selected: boolean; _student: string; _subject: string }
        Returns: undefined
      }
      study_plan_save: {
        Args: { _choice: Json; _student: string; _subject: string }
        Returns: undefined
      }
      subject_matches_grade: {
        Args: {
          _grade: string
          _level: Database["public"]["Enums"]["edu_level"]
          _subject: string
        }
        Returns: boolean
      }
      sync_ack_checkpoint: {
        Args: {
          _device: string
          _hash: string
          _scope: string
          _seq: number
          _student: string
        }
        Returns: string
      }
      sync_majority: { Args: never; Returns: number }
      sync_register_device: {
        Args: { _device: string; _label: string; _student: string }
        Returns: undefined
      }
      sync_revoke_device: {
        Args: { _device: string; _student: string }
        Returns: undefined
      }
      tariff_current: {
        Args: { _country: string }
        Returns: {
          amount_minor: number
          available: boolean
          country: string
          created_at: string
          created_by: string | null
          currency: string
          effective_at: string
          id: string
          program_code: string
          published_at: string | null
          published_by: string | null
          status: string
        }[]
        SetofOptions: {
          from: "*"
          to: "commercial_tariffs"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      tariff_publish: { Args: { _id: string }; Returns: undefined }
      tariff_save: {
        Args: {
          _amount: number
          _available: boolean
          _country: string
          _currency: string
          _effective: string
          _id: string
          _program: string
        }
        Returns: string
      }
    }
    Enums: {
      account_type: "adult" | "guardian"
      app_role: "owner" | "employee" | "guardian" | "student"
      editorial_status:
        | "draft"
        | "in_review"
        | "approved"
        | "published"
        | "retired"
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
      editorial_status: [
        "draft",
        "in_review",
        "approved",
        "published",
        "retired",
      ],
      edu_level: ["primaria", "secundaria", "universidad"],
      payment_status: ["active", "past_due", "canceled", "trial"],
      study_program: ["intensivo", "intermedio", "basico"],
    },
  },
} as const
