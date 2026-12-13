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
      agendas: {
        Row: {
          created_at: string
          created_by: string
          description: string | null
          ends_at: string
          id: string
          institution_id: string
          starts_at: string
          title: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          description?: string | null
          ends_at: string
          id?: string
          institution_id: string
          starts_at: string
          title: string
          visibility?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          description?: string | null
          ends_at?: string
          id?: string
          institution_id?: string
          starts_at?: string
          title?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "agendas_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agendas_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      approvals: {
        Row: {
          correction_request_id: string
          decided_at: string
          decided_by: string
          decision: Database["public"]["Enums"]["approval_status"]
          id: string
          institution_id: string
          reason: string | null
        }
        ComputedFields: never
        Insert: {
          correction_request_id: string
          decided_at?: string
          decided_by: string
          decision: Database["public"]["Enums"]["approval_status"]
          id?: string
          institution_id: string
          reason?: string | null
        }
        Update: {
          correction_request_id?: string
          decided_at?: string
          decided_by?: string
          decision?: Database["public"]["Enums"]["approval_status"]
          id?: string
          institution_id?: string
          reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "approvals_correction_request_id_fkey"
            columns: ["correction_request_id"]
            isOneToOne: true
            referencedRelation: "correction_requests"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approvals_decided_by_fkey"
            columns: ["decided_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "approvals_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      assignments: {
        Row: {
          assigned_at: string
          completed_at: string | null
          id: string
          institution_id: string
          occurrence_id: string | null
          staff_profile_id: string
          status: Database["public"]["Enums"]["assignment_status"]
          task_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string
          completed_at?: string | null
          id?: string
          institution_id: string
          occurrence_id?: string | null
          staff_profile_id: string
          status?: Database["public"]["Enums"]["assignment_status"]
          task_id: string
        }
        Update: {
          assigned_at?: string
          completed_at?: string | null
          id?: string
          institution_id?: string
          occurrence_id?: string | null
          staff_profile_id?: string
          status?: Database["public"]["Enums"]["assignment_status"]
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "assignments_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignments_occurrence_id_fkey"
            columns: ["occurrence_id"]
            isOneToOne: false
            referencedRelation: "schedule_occurrences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignments_staff_profile_id_fkey"
            columns: ["staff_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assignments_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance_records: {
        Row: {
          assignment_id: string
          checked_at: string
          created_at: string
          gps_accuracy_m: number | null
          gps_latitude: number | null
          gps_longitude: number | null
          id: string
          institution_id: string
          location_id: string
          occurrence_id: string
          staff_profile_id: string
          status: Database["public"]["Enums"]["attendance_status"]
          validation_metadata: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          assignment_id: string
          checked_at?: string
          created_at?: string
          gps_accuracy_m?: number | null
          gps_latitude?: number | null
          gps_longitude?: number | null
          id?: string
          institution_id: string
          location_id: string
          occurrence_id: string
          staff_profile_id: string
          status: Database["public"]["Enums"]["attendance_status"]
          validation_metadata?: NonNullable<Json>
        }
        Update: {
          assignment_id?: string
          checked_at?: string
          created_at?: string
          gps_accuracy_m?: number | null
          gps_latitude?: number | null
          gps_longitude?: number | null
          id?: string
          institution_id?: string
          location_id?: string
          occurrence_id?: string
          staff_profile_id?: string
          status?: Database["public"]["Enums"]["attendance_status"]
          validation_metadata?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "attendance_records_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: true
            referencedRelation: "assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_records_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_records_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_records_occurrence_id_fkey"
            columns: ["occurrence_id"]
            isOneToOne: false
            referencedRelation: "schedule_occurrences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_records_staff_profile_id_fkey"
            columns: ["staff_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_profile_id: string | null
          created_at: string
          entity_id: string | null
          entity_table: string
          id: number
          institution_id: string | null
          metadata: NonNullable<Json>
          request_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_profile_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_table: string
          id?: never
          institution_id?: string | null
          metadata?: NonNullable<Json>
          request_id?: string | null
        }
        Update: {
          action?: string
          actor_profile_id?: string | null
          created_at?: string
          entity_id?: string | null
          entity_table?: string
          id?: never
          institution_id?: string | null
          metadata?: NonNullable<Json>
          request_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_actor_profile_id_fkey"
            columns: ["actor_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_logs_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      classes: {
        Row: {
          created_at: string
          id: string
          institution_id: string
          name: string
          status: Database["public"]["Enums"]["record_status"]
          unit_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          institution_id: string
          name: string
          status?: Database["public"]["Enums"]["record_status"]
          unit_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          institution_id?: string
          name?: string
          status?: Database["public"]["Enums"]["record_status"]
          unit_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "classes_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "classes_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      correction_requests: {
        Row: {
          attendance_id: string
          created_at: string
          id: string
          institution_id: string
          proposed_checked_at: string | null
          proposed_status:
            | Database["public"]["Enums"]["attendance_status"]
            | null
          reason: string
          requested_by: string
          resolved_at: string | null
          status: Database["public"]["Enums"]["approval_status"]
        }
        ComputedFields: never
        Insert: {
          attendance_id: string
          created_at?: string
          id?: string
          institution_id: string
          proposed_checked_at?: string | null
          proposed_status?:
            | Database["public"]["Enums"]["attendance_status"]
            | null
          reason: string
          requested_by: string
          resolved_at?: string | null
          status?: Database["public"]["Enums"]["approval_status"]
        }
        Update: {
          attendance_id?: string
          created_at?: string
          id?: string
          institution_id?: string
          proposed_checked_at?: string | null
          proposed_status?:
            | Database["public"]["Enums"]["attendance_status"]
            | null
          reason?: string
          requested_by?: string
          resolved_at?: string | null
          status?: Database["public"]["Enums"]["approval_status"]
        }
        Relationships: [
          {
            foreignKeyName: "correction_requests_attendance_id_fkey"
            columns: ["attendance_id"]
            isOneToOne: false
            referencedRelation: "attendance_records"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "correction_requests_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "correction_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      file_metadata: {
        Row: {
          bucket_id: string
          created_at: string
          id: string
          institution_id: string
          mime_type: string
          object_path: string
          owner_profile_id: string | null
          size_bytes: number
        }
        ComputedFields: never
        Insert: {
          bucket_id: string
          created_at?: string
          id?: string
          institution_id: string
          mime_type: string
          object_path: string
          owner_profile_id?: string | null
          size_bytes: number
        }
        Update: {
          bucket_id?: string
          created_at?: string
          id?: string
          institution_id?: string
          mime_type?: string
          object_path?: string
          owner_profile_id?: string | null
          size_bytes?: number
        }
        Relationships: [
          {
            foreignKeyName: "file_metadata_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "file_metadata_owner_profile_id_fkey"
            columns: ["owner_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      institution_settings: {
        Row: {
          allow_staff_estimate: boolean
          geofence_radius_m: number
          institution_id: string
          late_grace_minutes: number
          min_gps_accuracy_m: number
          qr_ttl_seconds: number
          retention_days: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          allow_staff_estimate?: boolean
          geofence_radius_m?: number
          institution_id: string
          late_grace_minutes?: number
          min_gps_accuracy_m?: number
          qr_ttl_seconds?: number
          retention_days?: number
          updated_at?: string
        }
        Update: {
          allow_staff_estimate?: boolean
          geofence_radius_m?: number
          institution_id?: string
          late_grace_minutes?: number
          min_gps_accuracy_m?: number
          qr_ttl_seconds?: number
          retention_days?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "institution_settings_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: true
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      institutions: {
        Row: {
          created_at: string
          currency_code: string
          id: string
          is_active: boolean
          logo_path: string | null
          name: string
          slug: string
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          currency_code?: string
          id?: string
          is_active?: boolean
          logo_path?: string | null
          name: string
          slug: string
          timezone?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          currency_code?: string
          id?: string
          is_active?: boolean
          logo_path?: string | null
          name?: string
          slug?: string
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      invitations: {
        Row: {
          accepted_at: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          institution_id: string
          intended_role: Database["public"]["Enums"]["app_role"]
          invited_by: string
          revoked_at: string | null
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          created_at?: string
          email: string
          expires_at: string
          id?: string
          institution_id: string
          intended_role: Database["public"]["Enums"]["app_role"]
          invited_by: string
          revoked_at?: string | null
          token_hash: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          institution_id?: string
          intended_role?: Database["public"]["Enums"]["app_role"]
          invited_by?: string
          revoked_at?: string | null
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "invitations_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitations_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      locations: {
        Row: {
          created_at: string
          geofence_radius_m: number | null
          id: string
          institution_id: string
          latitude: number
          longitude: number
          name: string
          status: Database["public"]["Enums"]["record_status"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          geofence_radius_m?: number | null
          id?: string
          institution_id: string
          latitude: number
          longitude: number
          name: string
          status?: Database["public"]["Enums"]["record_status"]
        }
        Update: {
          created_at?: string
          geofence_radius_m?: number | null
          id?: string
          institution_id?: string
          latitude?: number
          longitude?: number
          name?: string
          status?: Database["public"]["Enums"]["record_status"]
        }
        Relationships: [
          {
            foreignKeyName: "locations_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          id: string
          institution_id: string
          read_at: string | null
          recipient_profile_id: string
          title: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          institution_id: string
          read_at?: string | null
          recipient_profile_id: string
          title: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          institution_id?: string
          read_at?: string | null
          recipient_profile_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_recipient_profile_id_fkey"
            columns: ["recipient_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          account_status: Database["public"]["Enums"]["account_status"]
          auth_user_id: string
          avatar_path: string | null
          created_at: string
          disabled_at: string | null
          estimate_visible: boolean
          full_name: string
          id: string
          institution_id: string
          is_owner: boolean
          phone: string | null
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_status?: Database["public"]["Enums"]["account_status"]
          auth_user_id: string
          avatar_path?: string | null
          created_at?: string
          disabled_at?: string | null
          estimate_visible?: boolean
          full_name: string
          id?: string
          institution_id: string
          is_owner?: boolean
          phone?: string | null
          role: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Update: {
          account_status?: Database["public"]["Enums"]["account_status"]
          auth_user_id?: string
          avatar_path?: string | null
          created_at?: string
          disabled_at?: string | null
          estimate_visible?: boolean
          full_name?: string
          id?: string
          institution_id?: string
          is_owner?: boolean
          phone?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      qr_tokens: {
        Row: {
          assignment_id: string
          consumed_at: string | null
          created_at: string
          expires_at: string
          id: string
          institution_id: string
          location_id: string
          occurrence_id: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          assignment_id: string
          consumed_at?: string | null
          created_at?: string
          expires_at: string
          id?: string
          institution_id: string
          location_id: string
          occurrence_id: string
          token_hash: string
        }
        Update: {
          assignment_id?: string
          consumed_at?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          institution_id?: string
          location_id?: string
          occurrence_id?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "qr_tokens_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "qr_tokens_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "qr_tokens_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "qr_tokens_occurrence_id_fkey"
            columns: ["occurrence_id"]
            isOneToOne: false
            referencedRelation: "schedule_occurrences"
            referencedColumns: ["id"]
          },
        ]
      }
      schedule_occurrences: {
        Row: {
          created_at: string
          ends_at: string
          id: string
          institution_id: string
          location_id: string | null
          starts_at: string
          status: Database["public"]["Enums"]["record_status"]
          template_id: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ends_at: string
          id?: string
          institution_id: string
          location_id?: string | null
          starts_at: string
          status?: Database["public"]["Enums"]["record_status"]
          template_id?: string | null
          title: string
        }
        Update: {
          created_at?: string
          ends_at?: string
          id?: string
          institution_id?: string
          location_id?: string | null
          starts_at?: string
          status?: Database["public"]["Enums"]["record_status"]
          template_id?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "schedule_occurrences_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_occurrences_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_occurrences_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "schedule_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      schedule_templates: {
        Row: {
          created_at: string
          created_by: string
          effective_from: string
          effective_until: string | null
          ends_at: string
          id: string
          institution_id: string
          starts_at: string
          status: Database["public"]["Enums"]["record_status"]
          timezone: string
          title: string
          unit_id: string | null
          weekday: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          effective_from: string
          effective_until?: string | null
          ends_at: string
          id?: string
          institution_id: string
          starts_at: string
          status?: Database["public"]["Enums"]["record_status"]
          timezone?: string
          title: string
          unit_id?: string | null
          weekday?: number | null
        }
        Update: {
          created_at?: string
          created_by?: string
          effective_from?: string
          effective_until?: string | null
          ends_at?: string
          id?: string
          institution_id?: string
          starts_at?: string
          status?: Database["public"]["Enums"]["record_status"]
          timezone?: string
          title?: string
          unit_id?: string | null
          weekday?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "schedule_templates_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_templates_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_templates_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      task_types: {
        Row: {
          honor_eligible: boolean
          id: string
          institution_id: string
          name: string
          status: Database["public"]["Enums"]["record_status"]
        }
        ComputedFields: never
        Insert: {
          honor_eligible?: boolean
          id?: string
          institution_id: string
          name: string
          status?: Database["public"]["Enums"]["record_status"]
        }
        Update: {
          honor_eligible?: boolean
          id?: string
          institution_id?: string
          name?: string
          status?: Database["public"]["Enums"]["record_status"]
        }
        Relationships: [
          {
            foreignKeyName: "task_types_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          class_id: string | null
          created_at: string
          created_by: string
          description: string | null
          due_at: string | null
          id: string
          institution_id: string
          occurrence_id: string | null
          status: Database["public"]["Enums"]["record_status"]
          task_type_id: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          class_id?: string | null
          created_at?: string
          created_by: string
          description?: string | null
          due_at?: string | null
          id?: string
          institution_id: string
          occurrence_id?: string | null
          status?: Database["public"]["Enums"]["record_status"]
          task_type_id?: string | null
          title: string
        }
        Update: {
          class_id?: string | null
          created_at?: string
          created_by?: string
          description?: string | null
          due_at?: string | null
          id?: string
          institution_id?: string
          occurrence_id?: string | null
          status?: Database["public"]["Enums"]["record_status"]
          task_type_id?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_occurrence_id_fkey"
            columns: ["occurrence_id"]
            isOneToOne: false
            referencedRelation: "schedule_occurrences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_task_type_id_fkey"
            columns: ["task_type_id"]
            isOneToOne: false
            referencedRelation: "task_types"
            referencedColumns: ["id"]
          },
        ]
      }
      units: {
        Row: {
          created_at: string
          description: string | null
          id: string
          institution_id: string
          name: string
          status: Database["public"]["Enums"]["record_status"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          institution_id: string
          name: string
          status?: Database["public"]["Enums"]["record_status"]
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          institution_id?: string
          name?: string
          status?: Database["public"]["Enums"]["record_status"]
        }
        Relationships: [
          {
            foreignKeyName: "units_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
        ]
      }
      verified_activities: {
        Row: {
          assignment_id: string
          attendance_id: string | null
          duration_minutes: number | null
          eligible_for_honor: boolean
          id: string
          institution_id: string
          quantity: number
          source_revision: number
          verified_at: string
          verified_by: string
        }
        ComputedFields: never
        Insert: {
          assignment_id: string
          attendance_id?: string | null
          duration_minutes?: number | null
          eligible_for_honor?: boolean
          id?: string
          institution_id: string
          quantity?: number
          source_revision?: number
          verified_at?: string
          verified_by: string
        }
        Update: {
          assignment_id?: string
          attendance_id?: string | null
          duration_minutes?: number | null
          eligible_for_honor?: boolean
          id?: string
          institution_id?: string
          quantity?: number
          source_revision?: number
          verified_at?: string
          verified_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "verified_activities_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: true
            referencedRelation: "assignments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "verified_activities_attendance_id_fkey"
            columns: ["attendance_id"]
            isOneToOne: false
            referencedRelation: "attendance_records"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "verified_activities_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "verified_activities_verified_by_fkey"
            columns: ["verified_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_invitation: {
        Args: {
          p_auth_user_id: string
          p_full_name: string
          p_invitation_id: string
          p_token: string
          p_username: string
        }
        Returns: string
      }
      api_calculate_estimate: {
        Args: { p_end: string; p_start: string }
        Returns: string
      }
      api_claim_attendance: {
        Args: {
          p_accuracy: number
          p_lat: number
          p_lon: number
          p_token: string
        }
        Returns: string
      }
      api_decide_correction: {
        Args: {
          p_decision: Database["public"]["Enums"]["approval_status"]
          p_reason?: string
          p_request_id: string
        }
        Returns: undefined
      }
      api_issue_qr: {
        Args: {
          p_assignment_id: string
          p_location_id: string
          p_occurrence_id: string
        }
        Returns: string
      }
      api_request_attendance_correction: {
        Args: {
          p_attendance_id: string
          p_checked_at: string
          p_reason: string
          p_status: Database["public"]["Enums"]["attendance_status"]
        }
        Returns: string
      }
    }
    Enums: {
      account_status: "invited" | "active" | "suspended" | "disabled"
      app_role: "admin" | "supervisor" | "staff"
      approval_status: "pending" | "approved" | "rejected" | "cancelled"
      assignment_status: "assigned" | "accepted" | "completed" | "cancelled"
      attendance_status: "present" | "late" | "excused" | "rejected"
      estimate_status: "draft" | "reviewed" | "void"
      rate_unit: "per_activity" | "per_hour" | "per_session" | "fixed"
      record_status: "draft" | "active" | "cancelled" | "archived"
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
      account_status: ["invited", "active", "suspended", "disabled"],
      app_role: ["admin", "supervisor", "staff"],
      approval_status: ["pending", "approved", "rejected", "cancelled"],
      assignment_status: ["assigned", "accepted", "completed", "cancelled"],
      attendance_status: ["present", "late", "excused", "rejected"],
      estimate_status: ["draft", "reviewed", "void"],
      rate_unit: ["per_activity", "per_hour", "per_session", "fixed"],
      record_status: ["draft", "active", "cancelled", "archived"],
    },
  },
} as const
