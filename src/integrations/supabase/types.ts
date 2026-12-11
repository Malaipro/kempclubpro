import type { PromoCampaign, PromoOffer, PromoStats } from '@/lib/promo';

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
    PostgrestVersion: "13.0.5"
  }
  public: {
    Tables: {
      achievement_types: {
        Row: {
          color: string
          created_at: string
          description: string | null
          icon: string
          id: string
          name: string
          shape: string
        }
        ComputedFields: never
        Insert: {
          color: string
          created_at?: string
          description?: string | null
          icon: string
          id?: string
          name: string
          shape: string
        }
        Update: {
          color?: string
          created_at?: string
          description?: string | null
          icon?: string
          id?: string
          name?: string
          shape?: string
        }
        Relationships: []
      }
      achievements: {
        Row: {
          badge_type: string
          category: string
          created_at: string
          criteria: NonNullable<Json>
          description: string
          icon_color: string | null
          icon_name: string | null
          id: string
          is_active: boolean | null
          name: string
          points_reward: number | null
        }
        ComputedFields: never
        Insert: {
          badge_type: string
          category: string
          created_at?: string
          criteria: NonNullable<Json>
          description: string
          icon_color?: string | null
          icon_name?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          points_reward?: number | null
        }
        Update: {
          badge_type?: string
          category?: string
          created_at?: string
          criteria?: NonNullable<Json>
          description?: string
          icon_color?: string | null
          icon_name?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          points_reward?: number | null
        }
        Relationships: []
      }
      activities: {
        Row: {
          category: string
          created_at: string
          description: string | null
          difficulty_level: number | null
          duration_minutes: number | null
          id: string
          is_active: boolean | null
          name: string
          points: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          description?: string | null
          difficulty_level?: number | null
          duration_minutes?: number | null
          id?: string
          is_active?: boolean | null
          name: string
          points?: number | null
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          difficulty_level?: number | null
          duration_minutes?: number | null
          id?: string
          is_active?: boolean | null
          name?: string
          points?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      activity_checkins: {
        Row: {
          activity_type: string
          checked_at: string
          created_at: string
          id: string
          stream_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          activity_type: string
          checked_at?: string
          created_at?: string
          id?: string
          stream_id?: string | null
          user_id: string
        }
        Update: {
          activity_type?: string
          checked_at?: string
          created_at?: string
          id?: string
          stream_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "activity_checkins_stream_id_fkey"
            columns: ["stream_id"]
            isOneToOne: false
            referencedRelation: "streams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activity_checkins_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "_resident_activity_ranks"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "activity_checkins_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      admin_access_log: {
        Row: {
          accessed_at: string | null
          action: string
          admin_user_id: string | null
          id: string
          ip_address: unknown
          table_name: string
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          accessed_at?: string | null
          action: string
          admin_user_id?: string | null
          id?: string
          ip_address?: unknown
          table_name: string
          user_agent?: string | null
        }
        Update: {
          accessed_at?: string | null
          action?: string
          admin_user_id?: string | null
          id?: string
          ip_address?: unknown
          table_name?: string
          user_agent?: string | null
        }
        Relationships: []
      }
      admin_sessions: {
        Row: {
          created_at: string | null
          expires_at: string | null
          id: string
          ip_address: unknown
          is_active: boolean | null
          last_activity: string | null
          session_token: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          expires_at?: string | null
          id?: string
          ip_address?: unknown
          is_active?: boolean | null
          last_activity?: string | null
          session_token: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          expires_at?: string | null
          id?: string
          ip_address?: unknown
          is_active?: boolean | null
          last_activity?: string | null
          session_token?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      application_notes: {
        Row: {
          author_id: string | null
          created_at: string
          id: string
          note: string
          submission_id: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          created_at?: string
          id?: string
          note: string
          submission_id: string
        }
        Update: {
          author_id?: string | null
          created_at?: string
          id?: string
          note?: string
          submission_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "application_notes_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "contact_submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      application_reminders: {
        Row: {
          author_id: string | null
          comment: string | null
          created_at: string
          done: boolean
          id: string
          remind_at: string
          sent: boolean
          sent_at: string | null
          submission_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          comment?: string | null
          created_at?: string
          done?: boolean
          id?: string
          remind_at: string
          sent?: boolean
          sent_at?: string | null
          submission_id: string
          updated_at?: string
        }
        Update: {
          author_id?: string | null
          comment?: string | null
          created_at?: string
          done?: boolean
          id?: string
          remind_at?: string
          sent?: boolean
          sent_at?: string | null
          submission_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "application_reminders_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "contact_submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      ascetic_activities: {
        Row: {
          activity_type: string
          ascetic_type_id: string | null
          challenge_duration: number | null
          challenge_name: string | null
          completed_at: string
          completion_percentage: number | null
          created_at: string
          duration_minutes: number | null
          id: string
          last_checkin_date: string | null
          notes: string | null
          points_earned: number | null
          streak: number
          user_id: string
          verified: boolean | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          activity_type: string
          ascetic_type_id?: string | null
          challenge_duration?: number | null
          challenge_name?: string | null
          completed_at?: string
          completion_percentage?: number | null
          created_at?: string
          duration_minutes?: number | null
          id?: string
          last_checkin_date?: string | null
          notes?: string | null
          points_earned?: number | null
          streak?: number
          user_id: string
          verified?: boolean | null
          verified_by?: string | null
        }
        Update: {
          activity_type?: string
          ascetic_type_id?: string | null
          challenge_duration?: number | null
          challenge_name?: string | null
          completed_at?: string
          completion_percentage?: number | null
          created_at?: string
          duration_minutes?: number | null
          id?: string
          last_checkin_date?: string | null
          notes?: string | null
          points_earned?: number | null
          streak?: number
          user_id?: string
          verified?: boolean | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "ascetic_activities_ascetic_type_id_fkey"
            columns: ["ascetic_type_id"]
            isOneToOne: false
            referencedRelation: "ascetic_types"
            referencedColumns: ["id"]
          },
        ]
      }
      ascetic_types: {
        Row: {
          created_at: string
          default_duration_minutes: number | null
          default_points: number | null
          description: string | null
          id: string
          is_active: boolean | null
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          default_duration_minutes?: number | null
          default_points?: number | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          default_duration_minutes?: number | null
          default_points?: number | null
          description?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      audit_log: {
        Row: {
          action: string
          id: string
          ip_address: unknown
          record_id: string | null
          table_name: string | null
          timestamp: string | null
          user_agent: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          id?: string
          ip_address?: unknown
          record_id?: string | null
          table_name?: string | null
          timestamp?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          id?: string
          ip_address?: unknown
          record_id?: string | null
          table_name?: string | null
          timestamp?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      broadcast_messages: {
        Row: {
          audience: string
          buttons: NonNullable<Json>
          channel: string
          created_at: string
          created_by: string | null
          file_url: string | null
          filter_snapshot: Json | null
          id: string
          push_failed: number | null
          push_sent: number | null
          push_started_at: string | null
          push_subscribed: number | null
          recipients_count: number
          sent_at: string | null
          status: string
          target_user_ids: string[] | null
          text: string
        }
        ComputedFields: never
        Insert: {
          audience?: string
          buttons?: NonNullable<Json>
          channel?: string
          created_at?: string
          created_by?: string | null
          file_url?: string | null
          filter_snapshot?: Json | null
          id?: string
          push_failed?: number | null
          push_sent?: number | null
          push_started_at?: string | null
          push_subscribed?: number | null
          recipients_count?: number
          sent_at?: string | null
          status?: string
          target_user_ids?: string[] | null
          text: string
        }
        Update: {
          audience?: string
          buttons?: NonNullable<Json>
          channel?: string
          created_at?: string
          created_by?: string | null
          file_url?: string | null
          filter_snapshot?: Json | null
          id?: string
          push_failed?: number | null
          push_sent?: number | null
          push_started_at?: string | null
          push_subscribed?: number | null
          recipients_count?: number
          sent_at?: string | null
          status?: string
          target_user_ids?: string[] | null
          text?: string
        }
        Relationships: []
      }
      broadcast_responses: {
        Row: {
          action_target_id: string | null
          action_type: string
          broadcast_id: string
          button_id: string
          button_label: string
          created_at: string
          display_name: string | null
          id: string
          phone: string | null
          telegram_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action_target_id?: string | null
          action_type?: string
          broadcast_id: string
          button_id: string
          button_label: string
          created_at?: string
          display_name?: string | null
          id?: string
          phone?: string | null
          telegram_id?: string | null
          user_id: string
        }
        Update: {
          action_target_id?: string | null
          action_type?: string
          broadcast_id?: string
          button_id?: string
          button_label?: string
          created_at?: string
          display_name?: string | null
          id?: string
          phone?: string | null
          telegram_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "broadcast_responses_broadcast_id_fkey"
            columns: ["broadcast_id"]
            isOneToOne: false
            referencedRelation: "broadcast_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      broadcasts: {
        Row: {
          audience_cnt: number
          created_at: string
          created_by: string
          filter_json: Json | null
          id: string
          message_text: string
          sent_cnt: number | null
          status: string
        }
        ComputedFields: never
        Insert: {
          audience_cnt: number
          created_at?: string
          created_by: string
          filter_json?: Json | null
          id?: string
          message_text: string
          sent_cnt?: number | null
          status?: string
        }
        Update: {
          audience_cnt?: number
          created_at?: string
          created_by?: string
          filter_json?: Json | null
          id?: string
          message_text?: string
          sent_cnt?: number | null
          status?: string
        }
        Relationships: []
      }
      captain_ratings: {
        Row: {
          captain_user_id: string
          completed_count: number | null
          created_at: string
          id: string
          members_count: number | null
          stream_id: string
          team_rating: number | null
        }
        ComputedFields: never
        Insert: {
          captain_user_id: string
          completed_count?: number | null
          created_at?: string
          id?: string
          members_count?: number | null
          stream_id: string
          team_rating?: number | null
        }
        Update: {
          captain_user_id?: string
          completed_count?: number | null
          created_at?: string
          id?: string
          members_count?: number | null
          stream_id?: string
          team_rating?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "captain_ratings_captain_user_id_fkey"
            columns: ["captain_user_id"]
            isOneToOne: false
            referencedRelation: "_resident_activity_ranks"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "captain_ratings_captain_user_id_fkey"
            columns: ["captain_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "captain_ratings_stream_id_fkey"
            columns: ["stream_id"]
            isOneToOne: false
            referencedRelation: "streams"
            referencedColumns: ["id"]
          },
        ]
      }
      captain_team_members: {
        Row: {
          captain_comment: string | null
          comment_updated_at: string | null
          created_at: string
          id: string
          is_active: boolean
          team_id: string
          traffic_light: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          captain_comment?: string | null
          comment_updated_at?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          team_id: string
          traffic_light?: string
          user_id: string
        }
        Update: {
          captain_comment?: string | null
          comment_updated_at?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          team_id?: string
          traffic_light?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "captain_team_members_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "captain_teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "captain_team_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "_resident_activity_ranks"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "captain_team_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      captain_teams: {
        Row: {
          captain_user_id: string
          created_at: string
          id: string
          name: string | null
          stream_id: string
        }
        ComputedFields: never
        Insert: {
          captain_user_id: string
          created_at?: string
          id?: string
          name?: string | null
          stream_id: string
        }
        Update: {
          captain_user_id?: string
          created_at?: string
          id?: string
          name?: string | null
          stream_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "captain_teams_captain_user_id_fkey"
            columns: ["captain_user_id"]
            isOneToOne: false
            referencedRelation: "_resident_activity_ranks"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "captain_teams_captain_user_id_fkey"
            columns: ["captain_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "captain_teams_stream_id_fkey"
            columns: ["stream_id"]
            isOneToOne: false
            referencedRelation: "streams"
            referencedColumns: ["id"]
          },
        ]
      }
      challenge_entries: {
        Row: {
          challenge_id: string
          created_at: string | null
          entry_date: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          challenge_id: string
          created_at?: string | null
          entry_date?: string
          id?: string
          user_id: string
        }
        Update: {
          challenge_id?: string
          created_at?: string | null
          entry_date?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "challenge_entries_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "challenges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "challenge_entries_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "_resident_activity_ranks"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "challenge_entries_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      challenges: {
        Row: {
          challenge_type: string
          created_at: string
          description: string | null
          end_date: string | null
          id: string
          is_active: boolean | null
          max_participants: number | null
          max_per_day: number | null
          name: string
          points_reward: number | null
          prize_description: string | null
          requirements: Json | null
          start_date: string | null
          target_statuses: Json | null
          target_tag_ids: Json | null
        }
        ComputedFields: never
        Insert: {
          challenge_type: string
          created_at?: string
          description?: string | null
          end_date?: string | null
          id?: string
          is_active?: boolean | null
          max_participants?: number | null
          max_per_day?: number | null
          name: string
          points_reward?: number | null
          prize_description?: string | null
          requirements?: Json | null
          start_date?: string | null
          target_statuses?: Json | null
          target_tag_ids?: Json | null
        }
        Update: {
          challenge_type?: string
          created_at?: string
          description?: string | null
          end_date?: string | null
          id?: string
          is_active?: boolean | null
          max_participants?: number | null
          max_per_day?: number | null
          name?: string
          points_reward?: number | null
          prize_description?: string | null
          requirements?: Json | null
          start_date?: string | null
          target_statuses?: Json | null
          target_tag_ids?: Json | null
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          content: string | null
          created_at: string
          deleted_by: string | null
          file_type: string | null
          file_url: string | null
          id: string
          is_deleted: boolean
          topic_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content?: string | null
          created_at?: string
          deleted_by?: string | null
          file_type?: string | null
          file_url?: string | null
          id?: string
          is_deleted?: boolean
          topic_id: string
          user_id: string
        }
        Update: {
          content?: string | null
          created_at?: string
          deleted_by?: string | null
          file_type?: string | null
          file_url?: string | null
          id?: string
          is_deleted?: boolean
          topic_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "chat_topics"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_spaces: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          name: string
          sort_order: number
          target_status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          sort_order?: number
          target_status: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          sort_order?: number
          target_status?: string
        }
        Relationships: []
      }
      chat_topics: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          name: string
          sort_order: number
          space_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          sort_order?: number
          space_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          sort_order?: number
          space_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_topics_space_id_fkey"
            columns: ["space_id"]
            isOneToOne: false
            referencedRelation: "chat_spaces"
            referencedColumns: ["id"]
          },
        ]
      }
      checkpoint_questions: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          question_text: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          question_text: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          question_text?: string
          sort_order?: number
        }
        Relationships: []
      }
      club_recurring_occurrences: {
        Row: {
          created_at: string
          occurrence_date: string
          occurrence_key: string
          original_end: string
          original_location: string
          original_start: string
          original_week_anchor: string
          schedule_id: string | null
          series_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          occurrence_date: string
          occurrence_key: string
          original_end: string
          original_location: string
          original_start: string
          original_week_anchor: string
          schedule_id?: string | null
          series_id: string
        }
        Update: {
          created_at?: string
          occurrence_date?: string
          occurrence_key?: string
          original_end?: string
          original_location?: string
          original_start?: string
          original_week_anchor?: string
          schedule_id?: string | null
          series_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "club_recurring_occurrences_schedule_id_fkey"
            columns: ["schedule_id"]
            isOneToOne: false
            referencedRelation: "_resident_activity_visits"
            referencedColumns: ["schedule_id"]
          },
          {
            foreignKeyName: "club_recurring_occurrences_schedule_id_fkey"
            columns: ["schedule_id"]
            isOneToOne: false
            referencedRelation: "_resident_club_event_backfill_candidates"
            referencedColumns: ["schedule_id"]
          },
          {
            foreignKeyName: "club_recurring_occurrences_schedule_id_fkey"
            columns: ["schedule_id"]
            isOneToOne: false
            referencedRelation: "schedules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "club_recurring_occurrences_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: false
            referencedRelation: "club_recurring_series"
            referencedColumns: ["id"]
          },
        ]
      }
      club_recurring_series: {
        Row: {
          club_kind: string
          color: string | null
          created_at: string
          created_by: string
          description: string | null
          first_date: string
          frequency: string
          id: string
          identity_key: string
          local_end_time: string
          local_start_time: string
          location: string | null
          normalized_location: string
          title: string
          until_date: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          club_kind: string
          color?: string | null
          created_at?: string
          created_by: string
          description?: string | null
          first_date: string
          frequency: string
          id?: string
          identity_key: string
          local_end_time: string
          local_start_time: string
          location?: string | null
          normalized_location: string
          title: string
          until_date: string
          updated_at?: string
        }
        Update: {
          club_kind?: string
          color?: string | null
          created_at?: string
          created_by?: string
          description?: string | null
          first_date?: string
          frequency?: string
          id?: string
          identity_key?: string
          local_end_time?: string
          local_start_time?: string
          location?: string | null
          normalized_location?: string
          title?: string
          until_date?: string
          updated_at?: string
        }
        Relationships: []
      }
      coin_rules: {
        Row: {
          code: string
          coin_amount: number
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          coin_amount?: number
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          updated_at?: string
        }
        Update: {
          code?: string
          coin_amount?: number
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      coin_transactions: {
        Row: {
          amount: number
          created_at: string
          created_by: string | null
          id: string
          reason: string
          rule_id: string | null
          source_id: string | null
          source_type: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          created_by?: string | null
          id?: string
          reason: string
          rule_id?: string | null
          source_id?: string | null
          source_type?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string | null
          id?: string
          reason?: string
          rule_id?: string | null
          source_id?: string | null
          source_type?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "coin_transactions_rule_id_fkey"
            columns: ["rule_id"]
            isOneToOne: false
            referencedRelation: "coin_rules"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_rate_limit: {
        Row: {
          created_at: string | null
          id: string
          ip_address: unknown
          submission_count: number | null
          window_start: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          ip_address: unknown
          submission_count?: number | null
          window_start?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          ip_address?: unknown
          submission_count?: number | null
          window_start?: string | null
        }
        Relationships: []
      }
      promo_campaigns: {
        Row: PromoCampaign
        Insert: Partial<PromoCampaign> & Pick<PromoCampaign, 'name' | 'title'>
        Update: Partial<PromoCampaign>
        Relationships: []
      }
      contact_submissions: {
        Row: {
          promo_campaign_id: string | null
          promo_cta: string | null
          promo_lead_kind: string | null
          course: string | null
          created_at: string
          enrolled_user_id: string | null
          id: string
          landing_page: string | null
          message: string | null
          name: string
          notify_error: string | null
          notify_failed: boolean
          phone: string
          processed: boolean | null
          processed_at: string | null
          processed_by: string | null
          ref_code: string | null
          referral_code: string | null
          referrer: string | null
          referrer_user_id: string | null
          social: string | null
          status: string
          stream_id: string | null
          utm_data: Json | null
        }
        ComputedFields: never
        Insert: {
          promo_campaign_id?: string | null
          promo_cta?: string | null
          promo_lead_kind?: string | null
          course?: string | null
          created_at?: string
          enrolled_user_id?: string | null
          id?: string
          landing_page?: string | null
          message?: string | null
          name: string
          notify_error?: string | null
          notify_failed?: boolean
          phone: string
          processed?: boolean | null
          processed_at?: string | null
          processed_by?: string | null
          ref_code?: string | null
          referral_code?: string | null
          referrer?: string | null
          referrer_user_id?: string | null
          social?: string | null
          status?: string
          stream_id?: string | null
          utm_data?: Json | null
        }
        Update: {
          promo_campaign_id?: string | null
          promo_cta?: string | null
          promo_lead_kind?: string | null
          course?: string | null
          created_at?: string
          enrolled_user_id?: string | null
          id?: string
          landing_page?: string | null
          message?: string | null
          name?: string
          notify_error?: string | null
          notify_failed?: boolean
          phone?: string
          processed?: boolean | null
          processed_at?: string | null
          processed_by?: string | null
          ref_code?: string | null
          referral_code?: string | null
          referrer?: string | null
          referrer_user_id?: string | null
          social?: string | null
          status?: string
          stream_id?: string | null
          utm_data?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "contact_submissions_stream_id_fkey"
            columns: ["stream_id"]
            isOneToOne: false
            referencedRelation: "streams"
            referencedColumns: ["id"]
          },
        ]
      }
      content_blocks: {
        Row: {
          block_key: string
          content: string | null
          created_at: string
          id: string
          image_url: string | null
          is_active: boolean | null
          metadata: Json | null
          title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          block_key: string
          content?: string | null
          created_at?: string
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          metadata?: Json | null
          title?: string | null
          updated_at?: string
        }
        Update: {
          block_key?: string
          content?: string | null
          created_at?: string
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          metadata?: Json | null
          title?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      contract_data: {
        Row: {
          created_at: string | null
          id: string
          inn: string | null
          passport_department_code: string | null
          passport_issued_by: string | null
          passport_issued_date: string | null
          passport_number: string | null
          passport_series: string | null
          registration_address: string | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          inn?: string | null
          passport_department_code?: string | null
          passport_issued_by?: string | null
          passport_issued_date?: string | null
          passport_number?: string | null
          passport_series?: string | null
          registration_address?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          inn?: string | null
          passport_department_code?: string | null
          passport_issued_by?: string | null
          passport_issued_date?: string | null
          passport_number?: string | null
          passport_series?: string | null
          registration_address?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      contracts: {
        Row: {
          created_at: string | null
          id: string
          pdf_url: string | null
          podpislon_document_id: string | null
          sent_at: string | null
          signed_at: string | null
          signed_pdf_url: string | null
          status: string
          stream_id: string | null
          updated_at: string | null
          user_id: string
          viewed_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          pdf_url?: string | null
          podpislon_document_id?: string | null
          sent_at?: string | null
          signed_at?: string | null
          signed_pdf_url?: string | null
          status?: string
          stream_id?: string | null
          updated_at?: string | null
          user_id: string
          viewed_at?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          pdf_url?: string | null
          podpislon_document_id?: string | null
          sent_at?: string | null
          signed_at?: string | null
          signed_pdf_url?: string | null
          status?: string
          stream_id?: string | null
          updated_at?: string | null
          user_id?: string
          viewed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contracts_stream_id_fkey"
            columns: ["stream_id"]
            isOneToOne: false
            referencedRelation: "streams"
            referencedColumns: ["id"]
          },
        ]
      }
      cooper_test_results: {
        Row: {
          age: number | null
          created_at: string
          fitness_level: string | null
          gender: string | null
          id: string
          notes: string | null
          test_date: string
          test_phase: string | null
          total_minutes: number | null
          total_seconds: number | null
          total_time: number | null
          user_id: string
          verified: boolean | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          age?: number | null
          created_at?: string
          fitness_level?: string | null
          gender?: string | null
          id?: string
          notes?: string | null
          test_date?: string
          test_phase?: string | null
          total_minutes?: number | null
          total_seconds?: number | null
          total_time?: number | null
          user_id: string
          verified?: boolean | null
          verified_by?: string | null
        }
        Update: {
          age?: number | null
          created_at?: string
          fitness_level?: string | null
          gender?: string | null
          id?: string
          notes?: string | null
          test_date?: string
          test_phase?: string | null
          total_minutes?: number | null
          total_seconds?: number | null
          total_time?: number | null
          user_id?: string
          verified?: boolean | null
          verified_by?: string | null
        }
        Relationships: []
      }
      crash_tests: {
        Row: {
          created_at: string
          id: string
          notes: string | null
          passed: boolean | null
          points_earned: number
          test_date: string
          test_type: string
          user_id: string
          verified: boolean | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          notes?: string | null
          passed?: boolean | null
          points_earned?: number
          test_date?: string
          test_type: string
          user_id: string
          verified?: boolean | null
          verified_by?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          notes?: string | null
          passed?: boolean | null
          points_earned?: number
          test_date?: string
          test_type?: string
          user_id?: string
          verified?: boolean | null
          verified_by?: string | null
        }
        Relationships: []
      }
      daily_prompts: {
        Row: {
          activity_type: string | null
          created_at: string | null
          day_of_week: number
          id: string
          is_active: boolean | null
          question_text: string
          sort_order: number | null
        }
        ComputedFields: never
        Insert: {
          activity_type?: string | null
          created_at?: string | null
          day_of_week: number
          id?: string
          is_active?: boolean | null
          question_text: string
          sort_order?: number | null
        }
        Update: {
          activity_type?: string | null
          created_at?: string | null
          day_of_week?: number
          id?: string
          is_active?: boolean | null
          question_text?: string
          sort_order?: number | null
        }
        Relationships: []
      }
      habit_progress: {
        Row: {
          completed: boolean | null
          created_at: string
          habit_id: string
          id: string
          notes: string | null
          progress_date: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed?: boolean | null
          created_at?: string
          habit_id: string
          id?: string
          notes?: string | null
          progress_date?: string
          user_id: string
        }
        Update: {
          completed?: boolean | null
          created_at?: string
          habit_id?: string
          id?: string
          notes?: string | null
          progress_date?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "habit_progress_habit_id_fkey"
            columns: ["habit_id"]
            isOneToOne: false
            referencedRelation: "participant_habits"
            referencedColumns: ["id"]
          },
        ]
      }
      hero_races: {
        Row: {
          created_at: string
          finished: boolean | null
          id: string
          notes: string | null
          points_earned: number
          race_date: string
          time_minutes: number | null
          user_id: string
          verified: boolean | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          finished?: boolean | null
          id?: string
          notes?: string | null
          points_earned?: number
          race_date?: string
          time_minutes?: number | null
          user_id: string
          verified?: boolean | null
          verified_by?: string | null
        }
        Update: {
          created_at?: string
          finished?: boolean | null
          id?: string
          notes?: string | null
          points_earned?: number
          race_date?: string
          time_minutes?: number | null
          user_id?: string
          verified?: boolean | null
          verified_by?: string | null
        }
        Relationships: []
      }
      homework_assignments: {
        Row: {
          content: string
          created_at: string
          created_by: string | null
          deadline: string | null
          file_url: string | null
          file_urls: NonNullable<Json>
          id: string
          is_active: boolean
          points_reward: number
          stream_id: string | null
          target_user_id: string | null
          theme: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          created_by?: string | null
          deadline?: string | null
          file_url?: string | null
          file_urls?: NonNullable<Json>
          id?: string
          is_active?: boolean
          points_reward?: number
          stream_id?: string | null
          target_user_id?: string | null
          theme?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          content?: string
          created_at?: string
          created_by?: string | null
          deadline?: string | null
          file_url?: string | null
          file_urls?: NonNullable<Json>
          id?: string
          is_active?: boolean
          points_reward?: number
          stream_id?: string | null
          target_user_id?: string | null
          theme?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "homework_assignments_stream_id_fkey"
            columns: ["stream_id"]
            isOneToOne: false
            referencedRelation: "streams"
            referencedColumns: ["id"]
          },
        ]
      }
      homework_submissions: {
        Row: {
          admin_comment: string | null
          assignment_id: string | null
          content: string | null
          created_at: string
          file_url: string | null
          file_urls: NonNullable<Json>
          homework_type: string
          id: string
          notes: string | null
          points_earned: number
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          submitted_at: string
          user_id: string
          verified: boolean | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          admin_comment?: string | null
          assignment_id?: string | null
          content?: string | null
          created_at?: string
          file_url?: string | null
          file_urls?: NonNullable<Json>
          homework_type: string
          id?: string
          notes?: string | null
          points_earned?: number
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          submitted_at?: string
          user_id: string
          verified?: boolean | null
          verified_by?: string | null
        }
        Update: {
          admin_comment?: string | null
          assignment_id?: string | null
          content?: string | null
          created_at?: string
          file_url?: string | null
          file_urls?: NonNullable<Json>
          homework_type?: string
          id?: string
          notes?: string | null
          points_earned?: number
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          submitted_at?: string
          user_id?: string
          verified?: boolean | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "homework_submissions_assignment_id_fkey"
            columns: ["assignment_id"]
            isOneToOne: false
            referencedRelation: "homework_assignments"
            referencedColumns: ["id"]
          },
        ]
      }
      intensive_streams: {
        Row: {
          created_at: string
          description: string | null
          end_date: string
          id: string
          is_active: boolean
          is_current: boolean
          name: string
          start_date: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          end_date: string
          id?: string
          is_active?: boolean
          is_current?: boolean
          name: string
          start_date: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          end_date?: string
          id?: string
          is_active?: boolean
          is_current?: boolean
          name?: string
          start_date?: string
          updated_at?: string
        }
        Relationships: []
      }
      internal_settings: {
        Row: {
          created_at: string
          key: string
          value: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          key: string
          value: string
        }
        Update: {
          created_at?: string
          key?: string
          value?: string
        }
        Relationships: []
      }
      journal_answers: {
        Row: {
          answer_text: string | null
          created_at: string
          entry_id: string
          id: string
          prompt_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          answer_text?: string | null
          created_at?: string
          entry_id: string
          id?: string
          prompt_id: string
          updated_at?: string
        }
        Update: {
          answer_text?: string | null
          created_at?: string
          entry_id?: string
          id?: string
          prompt_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "journal_answers_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "journal_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "journal_answers_prompt_id_fkey"
            columns: ["prompt_id"]
            isOneToOne: false
            referencedRelation: "journal_prompts"
            referencedColumns: ["id"]
          },
        ]
      }
      journal_emotions: {
        Row: {
          created_at: string
          emotion_name: string
          entry_id: string
          id: string
          intensity: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          emotion_name: string
          entry_id: string
          id?: string
          intensity?: number
        }
        Update: {
          created_at?: string
          emotion_name?: string
          entry_id?: string
          id?: string
          intensity?: number
        }
        Relationships: [
          {
            foreignKeyName: "journal_emotions_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "journal_entries"
            referencedColumns: ["id"]
          },
        ]
      }
      journal_entries: {
        Row: {
          created_at: string
          day_type: string
          entry_date: string
          id: string
          is_reviewed: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day_type: string
          entry_date: string
          id?: string
          is_reviewed?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          day_type?: string
          entry_date?: string
          id?: string
          is_reviewed?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      journal_prompts: {
        Row: {
          created_at: string
          day_type: string
          id: string
          is_active: boolean
          question_text: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day_type: string
          id?: string
          is_active?: boolean
          question_text: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          day_type?: string
          id?: string
          is_active?: boolean
          question_text?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      leaderboard: {
        Row: {
          bjj_points: number | null
          challenges_points: number | null
          id: string
          kamp_pyramid_points: number | null
          kickboxing_points: number | null
          last_updated: string | null
          monthly_points: number | null
          nutrition_points: number | null
          ofp_points: number | null
          rank_position: number | null
          tactical_points: number | null
          theory_points: number | null
          total_points: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bjj_points?: number | null
          challenges_points?: number | null
          id?: string
          kamp_pyramid_points?: number | null
          kickboxing_points?: number | null
          last_updated?: string | null
          monthly_points?: number | null
          nutrition_points?: number | null
          ofp_points?: number | null
          rank_position?: number | null
          tactical_points?: number | null
          theory_points?: number | null
          total_points?: number | null
          user_id: string
        }
        Update: {
          bjj_points?: number | null
          challenges_points?: number | null
          id?: string
          kamp_pyramid_points?: number | null
          kickboxing_points?: number | null
          last_updated?: string | null
          monthly_points?: number | null
          nutrition_points?: number | null
          ofp_points?: number | null
          rank_position?: number | null
          tactical_points?: number | null
          theory_points?: number | null
          total_points?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "leaderboard_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "_resident_activity_ranks"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "leaderboard_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      lectures: {
        Row: {
          attendance_type: string
          created_at: string
          id: string
          lecture_date: string
          lecture_type: string
          notes: string | null
          points_earned: number
          user_id: string
          verified: boolean | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          attendance_type?: string
          created_at?: string
          id?: string
          lecture_date?: string
          lecture_type: string
          notes?: string | null
          points_earned?: number
          user_id: string
          verified?: boolean | null
          verified_by?: string | null
        }
        Update: {
          attendance_type?: string
          created_at?: string
          id?: string
          lecture_date?: string
          lecture_type?: string
          notes?: string | null
          points_earned?: number
          user_id?: string
          verified?: boolean | null
          verified_by?: string | null
        }
        Relationships: []
      }
      mastermind_attendance: {
        Row: {
          attended: boolean
          id: string
          marked_at: string
          marked_by: string | null
          meeting_id: string
          member_id: string
        }
        ComputedFields: never
        Insert: {
          attended?: boolean
          id?: string
          marked_at?: string
          marked_by?: string | null
          meeting_id: string
          member_id: string
        }
        Update: {
          attended?: boolean
          id?: string
          marked_at?: string
          marked_by?: string | null
          meeting_id?: string
          member_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mastermind_attendance_meeting_id_fkey"
            columns: ["meeting_id"]
            isOneToOne: false
            referencedRelation: "mastermind_meetings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mastermind_attendance_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "mastermind_members"
            referencedColumns: ["id"]
          },
        ]
      }
      mastermind_entries: {
        Row: {
          admin_comment: string | null
          created_at: string | null
          entry_date: string
          id: string
          member_id: string
          my_tasks: string | null
          status: string | null
          summary: string
          track_id: string | null
        }
        ComputedFields: never
        Insert: {
          admin_comment?: string | null
          created_at?: string | null
          entry_date?: string
          id?: string
          member_id: string
          my_tasks?: string | null
          status?: string | null
          summary: string
          track_id?: string | null
        }
        Update: {
          admin_comment?: string | null
          created_at?: string | null
          entry_date?: string
          id?: string
          member_id?: string
          my_tasks?: string | null
          status?: string | null
          summary?: string
          track_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mastermind_entries_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "mastermind_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mastermind_entries_track_id_fkey"
            columns: ["track_id"]
            isOneToOne: false
            referencedRelation: "mastermind_tracks"
            referencedColumns: ["id"]
          },
        ]
      }
      mastermind_groups: {
        Row: {
          created_at: string | null
          description: string | null
          end_date: string | null
          id: string
          is_active: boolean | null
          name: string
          start_date: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          end_date?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          start_date?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          end_date?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          start_date?: string | null
        }
        Relationships: []
      }
      mastermind_meeting_reminders: {
        Row: {
          claimed_at: string | null
          created_at: string
          id: string
          meeting_id: string
          member_id: string
          sent_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string | null
          created_at?: string
          id?: string
          meeting_id: string
          member_id: string
          sent_at?: string | null
          user_id: string
        }
        Update: {
          claimed_at?: string | null
          created_at?: string
          id?: string
          meeting_id?: string
          member_id?: string
          sent_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mastermind_meeting_reminders_meeting_id_fkey"
            columns: ["meeting_id"]
            isOneToOne: false
            referencedRelation: "mastermind_meetings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mastermind_meeting_reminders_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "mastermind_members"
            referencedColumns: ["id"]
          },
        ]
      }
      mastermind_meetings: {
        Row: {
          created_at: string
          id: string
          meeting_date: string
          topic: string | null
          track_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          meeting_date: string
          topic?: string | null
          track_id: string
        }
        Update: {
          created_at?: string
          id?: string
          meeting_date?: string
          topic?: string | null
          track_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mastermind_meetings_track_id_fkey"
            columns: ["track_id"]
            isOneToOne: false
            referencedRelation: "mastermind_tracks"
            referencedColumns: ["id"]
          },
        ]
      }
      mastermind_members: {
        Row: {
          created_at: string | null
          end_date: string | null
          group_id: string | null
          id: string
          is_active: boolean | null
          plan: string | null
          request: string | null
          start_date: string | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          end_date?: string | null
          group_id?: string | null
          id?: string
          is_active?: boolean | null
          plan?: string | null
          request?: string | null
          start_date?: string | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          end_date?: string | null
          group_id?: string | null
          id?: string
          is_active?: boolean | null
          plan?: string | null
          request?: string | null
          start_date?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mastermind_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "mastermind_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mastermind_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "_resident_activity_ranks"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "mastermind_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      mastermind_task_reminders: {
        Row: {
          claimed_at: string
          created_at: string
          deadline: string | null
          id: string
          reminder_kind: string
          sent_at: string | null
          task_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string
          created_at?: string
          deadline?: string | null
          id?: string
          reminder_kind: string
          sent_at?: string | null
          task_id: string
          user_id: string
        }
        Update: {
          claimed_at?: string
          created_at?: string
          deadline?: string | null
          id?: string
          reminder_kind?: string
          sent_at?: string | null
          task_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mastermind_task_reminders_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "mastermind_tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      mastermind_tasks: {
        Row: {
          admin_comment: string | null
          approval_status: string | null
          completed_at: string | null
          created_at: string | null
          created_by: string | null
          deadline: string | null
          description: string | null
          failed_at: string | null
          file_url: string | null
          id: string
          is_completed: boolean | null
          is_failed: boolean
          member_id: string
          participant_comment: string | null
          sort_order: number | null
          title: string
          track_id: string | null
        }
        ComputedFields: never
        Insert: {
          admin_comment?: string | null
          approval_status?: string | null
          completed_at?: string | null
          created_at?: string | null
          created_by?: string | null
          deadline?: string | null
          description?: string | null
          failed_at?: string | null
          file_url?: string | null
          id?: string
          is_completed?: boolean | null
          is_failed?: boolean
          member_id: string
          participant_comment?: string | null
          sort_order?: number | null
          title: string
          track_id?: string | null
        }
        Update: {
          admin_comment?: string | null
          approval_status?: string | null
          completed_at?: string | null
          created_at?: string | null
          created_by?: string | null
          deadline?: string | null
          description?: string | null
          failed_at?: string | null
          file_url?: string | null
          id?: string
          is_completed?: boolean | null
          is_failed?: boolean
          member_id?: string
          participant_comment?: string | null
          sort_order?: number | null
          title?: string
          track_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "mastermind_tasks_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "_resident_activity_ranks"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "mastermind_tasks_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "mastermind_tasks_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "mastermind_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mastermind_tasks_track_id_fkey"
            columns: ["track_id"]
            isOneToOne: false
            referencedRelation: "mastermind_tracks"
            referencedColumns: ["id"]
          },
        ]
      }
      mastermind_track_goals: {
        Row: {
          created_at: string
          goal: string | null
          id: string
          member_id: string
          outcome: string | null
          plan: string | null
          request: string | null
          track_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          goal?: string | null
          id?: string
          member_id: string
          outcome?: string | null
          plan?: string | null
          request?: string | null
          track_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          goal?: string | null
          id?: string
          member_id?: string
          outcome?: string | null
          plan?: string | null
          request?: string | null
          track_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "mastermind_track_goals_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "mastermind_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mastermind_track_goals_track_id_fkey"
            columns: ["track_id"]
            isOneToOne: false
            referencedRelation: "mastermind_tracks"
            referencedColumns: ["id"]
          },
        ]
      }
      mastermind_tracks: {
        Row: {
          created_at: string
          description: string | null
          end_date: string
          group_id: string
          id: string
          start_date: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          end_date: string
          group_id: string
          id?: string
          start_date: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          end_date?: string
          group_id?: string
          id?: string
          start_date?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "mastermind_tracks_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "mastermind_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      materials: {
        Row: {
          available_to: string
          block_type: string
          content: string | null
          created_at: string
          created_by: string | null
          file_url: string | null
          id: string
          is_active: boolean
          link_url: string | null
          open_date: string | null
          sort_order: number
          status: string
          stream_id: string | null
          theme: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          available_to?: string
          block_type?: string
          content?: string | null
          created_at?: string
          created_by?: string | null
          file_url?: string | null
          id?: string
          is_active?: boolean
          link_url?: string | null
          open_date?: string | null
          sort_order?: number
          status?: string
          stream_id?: string | null
          theme?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          available_to?: string
          block_type?: string
          content?: string | null
          created_at?: string
          created_by?: string | null
          file_url?: string | null
          id?: string
          is_active?: boolean
          link_url?: string | null
          open_date?: string | null
          sort_order?: number
          status?: string
          stream_id?: string | null
          theme?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      moments: {
        Row: {
          created_at: string
          description: string | null
          id: string
          image_url: string
          is_active: boolean | null
          sort_order: number | null
          title: string | null
          updated_at: string
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          image_url: string
          is_active?: boolean | null
          sort_order?: number | null
          title?: string | null
          updated_at?: string
          video_url?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string
          is_active?: boolean | null
          sort_order?: number | null
          title?: string | null
          updated_at?: string
          video_url?: string | null
        }
        Relationships: []
      }
      notifications: {
        Row: {
          action_url: string | null
          created_at: string
          id: string
          is_read: boolean | null
          message: string
          notification_type: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action_url?: string | null
          created_at?: string
          id?: string
          is_read?: boolean | null
          message: string
          notification_type?: string | null
          title: string
          user_id: string
        }
        Update: {
          action_url?: string | null
          created_at?: string
          id?: string
          is_read?: boolean | null
          message?: string
          notification_type?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "_resident_activity_ranks"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      paid_booking_ledger: {
        Row: {
          actor: string | null
          amount_rub: number | null
          booking_id: string
          created_at: string
          id: number
          kind: string
          note: string | null
          request_key: string | null
        }
        ComputedFields: never
        Insert: {
          actor?: string | null
          amount_rub?: number | null
          booking_id: string
          created_at?: string
          id?: never
          kind: string
          note?: string | null
          request_key?: string | null
        }
        Update: {
          actor?: string | null
          amount_rub?: number | null
          booking_id?: string
          created_at?: string
          id?: never
          kind?: string
          note?: string | null
          request_key?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "paid_booking_ledger_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "paid_bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      paid_bookings: {
        Row: {
          booking_status: string
          cash_received_at: string | null
          cash_received_by: string | null
          cash_received_rub: number | null
          cash_rub: number
          created_at: string
          decided_at: string | null
          decided_by: string | null
          hold_expires_at: string
          id: string
          idempotency_key: string | null
          payment_status: string
          prepay_rub: number
          price_total_rub: number
          reported_at: string | null
          schedule_id: string
          schedule_participant_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          booking_status?: string
          cash_received_at?: string | null
          cash_received_by?: string | null
          cash_received_rub?: number | null
          cash_rub: number
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          hold_expires_at: string
          id?: string
          idempotency_key?: string | null
          payment_status?: string
          prepay_rub: number
          price_total_rub: number
          reported_at?: string | null
          schedule_id: string
          schedule_participant_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          booking_status?: string
          cash_received_at?: string | null
          cash_received_by?: string | null
          cash_received_rub?: number | null
          cash_rub?: number
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          hold_expires_at?: string
          id?: string
          idempotency_key?: string | null
          payment_status?: string
          prepay_rub?: number
          price_total_rub?: number
          reported_at?: string | null
          schedule_id?: string
          schedule_participant_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "paid_bookings_schedule_id_fkey"
            columns: ["schedule_id"]
            isOneToOne: false
            referencedRelation: "_resident_activity_visits"
            referencedColumns: ["schedule_id"]
          },
          {
            foreignKeyName: "paid_bookings_schedule_id_fkey"
            columns: ["schedule_id"]
            isOneToOne: false
            referencedRelation: "_resident_club_event_backfill_candidates"
            referencedColumns: ["schedule_id"]
          },
          {
            foreignKeyName: "paid_bookings_schedule_id_fkey"
            columns: ["schedule_id"]
            isOneToOne: false
            referencedRelation: "schedules"
            referencedColumns: ["id"]
          },
        ]
      }
      participant_checkpoints: {
        Row: {
          belly_cm: number | null
          body_fat_pct: number | null
          checkpoint_type: string
          chest_cm: number | null
          cooper_results: Json | null
          created_at: string
          filled_by: string | null
          hips_cm: number | null
          id: string
          main_achievement: string | null
          personal_goal: string | null
          personal_result: string | null
          photo_urls: Json | null
          pyramid_average: number | null
          pyramid_scores: Json | null
          stream_id: string
          updated_at: string
          user_id: string
          waist_cm: number | null
          weight_kg: number | null
        }
        ComputedFields: never
        Insert: {
          belly_cm?: number | null
          body_fat_pct?: number | null
          checkpoint_type: string
          chest_cm?: number | null
          cooper_results?: Json | null
          created_at?: string
          filled_by?: string | null
          hips_cm?: number | null
          id?: string
          main_achievement?: string | null
          personal_goal?: string | null
          personal_result?: string | null
          photo_urls?: Json | null
          pyramid_average?: number | null
          pyramid_scores?: Json | null
          stream_id: string
          updated_at?: string
          user_id: string
          waist_cm?: number | null
          weight_kg?: number | null
        }
        Update: {
          belly_cm?: number | null
          body_fat_pct?: number | null
          checkpoint_type?: string
          chest_cm?: number | null
          cooper_results?: Json | null
          created_at?: string
          filled_by?: string | null
          hips_cm?: number | null
          id?: string
          main_achievement?: string | null
          personal_goal?: string | null
          personal_result?: string | null
          photo_urls?: Json | null
          pyramid_average?: number | null
          pyramid_scores?: Json | null
          stream_id?: string
          updated_at?: string
          user_id?: string
          waist_cm?: number | null
          weight_kg?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "participant_checkpoints_stream_id_fkey"
            columns: ["stream_id"]
            isOneToOne: false
            referencedRelation: "streams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "participant_checkpoints_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "_resident_activity_ranks"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "participant_checkpoints_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      participant_habits: {
        Row: {
          completed_days: number | null
          created_at: string
          description: string | null
          end_date: string | null
          habit_name: string
          habit_type: string
          id: string
          is_active: boolean | null
          is_completed: boolean | null
          notes: string | null
          start_date: string
          target_days: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_days?: number | null
          created_at?: string
          description?: string | null
          end_date?: string | null
          habit_name: string
          habit_type?: string
          id?: string
          is_active?: boolean | null
          is_completed?: boolean | null
          notes?: string | null
          start_date: string
          target_days?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_days?: number | null
          created_at?: string
          description?: string | null
          end_date?: string | null
          habit_name?: string
          habit_type?: string
          id?: string
          is_active?: boolean | null
          is_completed?: boolean | null
          notes?: string | null
          start_date?: string
          target_days?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      participant_notes: {
        Row: {
          author_id: string
          created_at: string
          id: string
          note: string
          profile_user_id: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          created_at?: string
          id?: string
          note: string
          profile_user_id: string
        }
        Update: {
          author_id?: string
          created_at?: string
          id?: string
          note?: string
          profile_user_id?: string
        }
        Relationships: []
      }
      participant_reset_backups: {
        Row: {
          created_at: string
          operation_key: string
          payload: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          operation_key: string
          payload: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          created_at?: string
          operation_key?: string
          payload?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      participant_status_history: {
        Row: {
          changed_at: string
          changed_by: string | null
          id: string
          new_status: Database["public"]["Enums"]["participant_status_type"]
          old_status:
            | Database["public"]["Enums"]["participant_status_type"]
            | null
          profile_user_id: string
          stream_id: string | null
        }
        ComputedFields: never
        Insert: {
          changed_at?: string
          changed_by?: string | null
          id?: string
          new_status: Database["public"]["Enums"]["participant_status_type"]
          old_status?:
            | Database["public"]["Enums"]["participant_status_type"]
            | null
          profile_user_id: string
          stream_id?: string | null
        }
        Update: {
          changed_at?: string
          changed_by?: string | null
          id?: string
          new_status?: Database["public"]["Enums"]["participant_status_type"]
          old_status?:
            | Database["public"]["Enums"]["participant_status_type"]
            | null
          profile_user_id?: string
          stream_id?: string | null
        }
        Relationships: []
      }
      participant_tags: {
        Row: {
          color: string | null
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          color?: string | null
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          color?: string | null
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      participant_weekly_summaries: {
        Row: {
          created_at: string | null
          id: string
          summary: string
          team_id: string
          user_id: string
          week_end: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          summary: string
          team_id: string
          user_id: string
          week_end: string
          week_start: string
        }
        Update: {
          created_at?: string | null
          id?: string
          summary?: string
          team_id?: string
          user_id?: string
          week_end?: string
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "participant_weekly_summaries_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "captain_teams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "participant_weekly_summaries_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "_resident_activity_ranks"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "participant_weekly_summaries_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      path_game_access: {
        Row: {
          created_at: string
          requested_at: string
          review_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          requested_at?: string
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          requested_at?: string
          review_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      platform_documents: {
        Row: {
          content: string | null
          created_at: string
          doc_type: string
          file_url: string | null
          id: string
          is_active: boolean
          title: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          content?: string | null
          created_at?: string
          doc_type: string
          file_url?: string | null
          id?: string
          is_active?: boolean
          title: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          content?: string | null
          created_at?: string
          doc_type?: string
          file_url?: string | null
          id?: string
          is_active?: boolean
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      profile_tags: {
        Row: {
          created_at: string
          created_by: string | null
          profile_user_id: string
          tag_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          profile_user_id: string
          tag_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          profile_user_id?: string
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "participant_tags"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          approved: boolean | null
          approved_at: string | null
          approved_by: string | null
          avatar_url: string | null
          club_joined_at: string | null
          coaching_type: string
          codex_accepted_at: string | null
          created_at: string
          current_stream_id: string | null
          date_of_birth: string | null
          display_name: string | null
          email: string | null
          first_name: string | null
          height_cm: number | null
          id: string
          intensive_completed_at: string | null
          join_date: string | null
          last_name: string | null
          leaderboard_visible: boolean | null
          middle_name: string | null
          must_change_password: boolean | null
          participant_status:
            | Database["public"]["Enums"]["participant_status_type"]
            | null
          personal_data_consent: boolean | null
          personal_data_consent_date: string | null
          phone: string | null
          profile_private: boolean | null
          rank_position: number | null
          referral_code: string | null
          referral_coins: number
          stream_end_date: string | null
          stream_start_date: string | null
          telegram: string | null
          telegram_first_name: string | null
          telegram_id: string | null
          telegram_last_name: string | null
          telegram_link_code: string | null
          telegram_link_code_expires_at: string | null
          telegram_linked_at: string | null
          telegram_photo_url: string | null
          telegram_username: string | null
          total_points: number | null
          updated_at: string
          user_id: string
          weight_after_stream: number | null
          weight_before_stream: number | null
          weight_kg: number | null
        }
        ComputedFields: never
        Insert: {
          approved?: boolean | null
          approved_at?: string | null
          approved_by?: string | null
          avatar_url?: string | null
          club_joined_at?: string | null
          coaching_type?: string
          codex_accepted_at?: string | null
          created_at?: string
          current_stream_id?: string | null
          date_of_birth?: string | null
          display_name?: string | null
          email?: string | null
          first_name?: string | null
          height_cm?: number | null
          id?: string
          intensive_completed_at?: string | null
          join_date?: string | null
          last_name?: string | null
          leaderboard_visible?: boolean | null
          middle_name?: string | null
          must_change_password?: boolean | null
          participant_status?:
            | Database["public"]["Enums"]["participant_status_type"]
            | null
          personal_data_consent?: boolean | null
          personal_data_consent_date?: string | null
          phone?: string | null
          profile_private?: boolean | null
          rank_position?: number | null
          referral_code?: string | null
          referral_coins?: number
          stream_end_date?: string | null
          stream_start_date?: string | null
          telegram?: string | null
          telegram_first_name?: string | null
          telegram_id?: string | null
          telegram_last_name?: string | null
          telegram_link_code?: string | null
          telegram_link_code_expires_at?: string | null
          telegram_linked_at?: string | null
          telegram_photo_url?: string | null
          telegram_username?: string | null
          total_points?: number | null
          updated_at?: string
          user_id: string
          weight_after_stream?: number | null
          weight_before_stream?: number | null
          weight_kg?: number | null
        }
        Update: {
          approved?: boolean | null
          approved_at?: string | null
          approved_by?: string | null
          avatar_url?: string | null
          club_joined_at?: string | null
          coaching_type?: string
          codex_accepted_at?: string | null
          created_at?: string
          current_stream_id?: string | null
          date_of_birth?: string | null
          display_name?: string | null
          email?: string | null
          first_name?: string | null
          height_cm?: number | null
          id?: string
          intensive_completed_at?: string | null
          join_date?: string | null
          last_name?: string | null
          leaderboard_visible?: boolean | null
          middle_name?: string | null
          must_change_password?: boolean | null
          participant_status?:
            | Database["public"]["Enums"]["participant_status_type"]
            | null
          personal_data_consent?: boolean | null
          personal_data_consent_date?: string | null
          phone?: string | null
          profile_private?: boolean | null
          rank_position?: number | null
          referral_code?: string | null
          referral_coins?: number
          stream_end_date?: string | null
          stream_start_date?: string | null
          telegram?: string | null
          telegram_first_name?: string | null
          telegram_id?: string | null
          telegram_last_name?: string | null
          telegram_link_code?: string | null
          telegram_link_code_expires_at?: string | null
          telegram_linked_at?: string | null
          telegram_photo_url?: string | null
          telegram_username?: string | null
          total_points?: number | null
          updated_at?: string
          user_id?: string
          weight_after_stream?: number | null
          weight_before_stream?: number | null
          weight_kg?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_current_stream_id_fkey"
            columns: ["current_stream_id"]
            isOneToOne: false
            referencedRelation: "streams"
            referencedColumns: ["id"]
          },
        ]
      }
      public_profiles: {
        Row: {
          created_at: string
          current_stream_id: string | null
          display_name: string | null
          first_name: string | null
          id: string
          last_name: string | null
          participant_status:
            | Database["public"]["Enums"]["participant_status_type"]
            | null
          rank_position: number | null
          total_points: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_stream_id?: string | null
          display_name?: string | null
          first_name?: string | null
          id: string
          last_name?: string | null
          participant_status?:
            | Database["public"]["Enums"]["participant_status_type"]
            | null
          rank_position?: number | null
          total_points?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          current_stream_id?: string | null
          display_name?: string | null
          first_name?: string | null
          id?: string
          last_name?: string | null
          participant_status?:
            | Database["public"]["Enums"]["participant_status_type"]
            | null
          rank_position?: number | null
          total_points?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "public_profiles_current_stream_id_fkey"
            columns: ["current_stream_id"]
            isOneToOne: false
            referencedRelation: "streams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "public_profiles_profiles_fk"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      public_testimonials: {
        Row: {
          content: string | null
          created_at: string | null
          display_name: string | null
          id: string
          image_url: string | null
          is_active: boolean | null
          participant_title: string | null
          sort_order: number | null
          updated_at: string | null
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          content?: string | null
          created_at?: string | null
          display_name?: string | null
          id: string
          image_url?: string | null
          is_active?: boolean | null
          participant_title?: string | null
          sort_order?: number | null
          updated_at?: string | null
          video_url?: string | null
        }
        Update: {
          content?: string | null
          created_at?: string | null
          display_name?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          participant_title?: string | null
          sort_order?: number | null
          updated_at?: string | null
          video_url?: string | null
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string | null
          device_info: string | null
          endpoint: string
          id: string
          p256dh: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string | null
          device_info?: string | null
          endpoint: string
          id?: string
          p256dh: string
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string | null
          device_info?: string | null
          endpoint?: string
          id?: string
          p256dh?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_subscriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "_resident_activity_ranks"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "push_subscriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      pyramid_levels: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_unlocked: boolean
          level_number: number
          presentation_url: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_unlocked?: boolean
          level_number: number
          presentation_url?: string | null
          title: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_unlocked?: boolean
          level_number?: number
          presentation_url?: string | null
          title?: string
        }
        Relationships: []
      }
      referral_leads: {
        Row: {
          bitrix_deal_id: string | null
          bitrix_lead_id: string | null
          bitrix_status: string | null
          bitrix_synced_at: string | null
          bonus_amount: number | null
          bonus_awarded: boolean
          comment: string | null
          confirmed_at: string | null
          created_at: string
          email: string | null
          id: string
          name: string
          participant_user_id: string | null
          phone: string | null
          processed_by: string | null
          referral_code: string
          referrer_user_id: string
          reward_issued: boolean
          status: string
          telegram: string | null
        }
        ComputedFields: never
        Insert: {
          bitrix_deal_id?: string | null
          bitrix_lead_id?: string | null
          bitrix_status?: string | null
          bitrix_synced_at?: string | null
          bonus_amount?: number | null
          bonus_awarded?: boolean
          comment?: string | null
          confirmed_at?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name: string
          participant_user_id?: string | null
          phone?: string | null
          processed_by?: string | null
          referral_code: string
          referrer_user_id: string
          reward_issued?: boolean
          status?: string
          telegram?: string | null
        }
        Update: {
          bitrix_deal_id?: string | null
          bitrix_lead_id?: string | null
          bitrix_status?: string | null
          bitrix_synced_at?: string | null
          bonus_amount?: number | null
          bonus_awarded?: boolean
          comment?: string | null
          confirmed_at?: string | null
          created_at?: string
          email?: string | null
          id?: string
          name?: string
          participant_user_id?: string | null
          phone?: string | null
          processed_by?: string | null
          referral_code?: string
          referrer_user_id?: string
          reward_issued?: boolean
          status?: string
          telegram?: string | null
        }
        Relationships: []
      }
      referral_settings: {
        Row: {
          bonus_amount: number
          default_invite_text: string
          enabled: boolean
          id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          bonus_amount?: number
          default_invite_text?: string
          enabled?: boolean
          id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          bonus_amount?: number
          default_invite_text?: string
          enabled?: boolean
          id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      resident_club_event_reviewed_kinds: {
        Row: {
          club_kind: string
          review_note: string
          reviewed_at: string
          reviewed_by: string
          schedule_id: string
        }
        ComputedFields: never
        Insert: {
          club_kind: string
          review_note: string
          reviewed_at?: string
          reviewed_by?: string
          schedule_id: string
        }
        Update: {
          club_kind?: string
          review_note?: string
          reviewed_at?: string
          reviewed_by?: string
          schedule_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "resident_club_event_reviewed_kinds_schedule_id_fkey"
            columns: ["schedule_id"]
            isOneToOne: true
            referencedRelation: "_resident_activity_visits"
            referencedColumns: ["schedule_id"]
          },
          {
            foreignKeyName: "resident_club_event_reviewed_kinds_schedule_id_fkey"
            columns: ["schedule_id"]
            isOneToOne: true
            referencedRelation: "_resident_club_event_backfill_candidates"
            referencedColumns: ["schedule_id"]
          },
          {
            foreignKeyName: "resident_club_event_reviewed_kinds_schedule_id_fkey"
            columns: ["schedule_id"]
            isOneToOne: true
            referencedRelation: "schedules"
            referencedColumns: ["id"]
          },
        ]
      }
      resident_club_event_rollback_defs: {
        Row: {
          installed_definition: string | null
          object_name: string
          prior_definition: string
        }
        ComputedFields: never
        Insert: {
          installed_definition?: string | null
          object_name: string
          prior_definition: string
        }
        Update: {
          installed_definition?: string | null
          object_name?: string
          prior_definition?: string
        }
        Relationships: []
      }
      resident_crash_test_rollback_defs: {
        Row: {
          installed_definition: string | null
          object_name: string
          prior_definition: string
        }
        ComputedFields: never
        Insert: {
          installed_definition?: string | null
          object_name: string
          prior_definition: string
        }
        Update: {
          installed_definition?: string | null
          object_name?: string
          prior_definition?: string
        }
        Relationships: []
      }
      resident_reward_awards: {
        Row: {
          award_kind: string
          coins: number
          created_at: string
          created_by: string | null
          history: NonNullable<Json>
          id: string
          points: number
          reversed_at: string | null
          reversed_by: string | null
          schedule_id: string | null
          status: string
          updated_at: string
          user_id: string
          week_start: string | null
        }
        ComputedFields: never
        Insert: {
          award_kind: string
          coins?: number
          created_at?: string
          created_by?: string | null
          history?: NonNullable<Json>
          id?: string
          points?: number
          reversed_at?: string | null
          reversed_by?: string | null
          schedule_id?: string | null
          status?: string
          updated_at?: string
          user_id: string
          week_start?: string | null
        }
        Update: {
          award_kind?: string
          coins?: number
          created_at?: string
          created_by?: string | null
          history?: NonNullable<Json>
          id?: string
          points?: number
          reversed_at?: string | null
          reversed_by?: string | null
          schedule_id?: string | null
          status?: string
          updated_at?: string
          user_id?: string
          week_start?: string | null
        }
        Relationships: []
      }
      resident_reward_goals: {
        Row: {
          reward_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          reward_id: string
          user_id: string
        }
        Update: {
          reward_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "resident_reward_goals_reward_id_fkey"
            columns: ["reward_id"]
            isOneToOne: false
            referencedRelation: "rewards"
            referencedColumns: ["id"]
          },
        ]
      }
      reward_requests: {
        Row: {
          admin_comment: string | null
          cost_coins: number
          created_at: string
          fulfilled_at: string | null
          id: string
          reviewed_at: string | null
          reviewed_by: string | null
          reward_id: string
          status: string
          updated_at: string
          user_comment: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_comment?: string | null
          cost_coins: number
          created_at?: string
          fulfilled_at?: string | null
          id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          reward_id: string
          status?: string
          updated_at?: string
          user_comment?: string | null
          user_id: string
        }
        Update: {
          admin_comment?: string | null
          cost_coins?: number
          created_at?: string
          fulfilled_at?: string | null
          id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          reward_id?: string
          status?: string
          updated_at?: string
          user_comment?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reward_requests_reward_id_fkey"
            columns: ["reward_id"]
            isOneToOne: false
            referencedRelation: "rewards"
            referencedColumns: ["id"]
          },
        ]
      }
      rewards: {
        Row: {
          cost_coins: number
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          image_url: string | null
          is_active: boolean
          sort_order: number
          stock: number | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cost_coins: number
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          sort_order?: number
          stock?: number | null
          title: string
          updated_at?: string
        }
        Update: {
          cost_coins?: number
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          sort_order?: number
          stock?: number | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      role_audit_log: {
        Row: {
          action: string
          assigned_at: string
          assigned_by: string
          id: string
          notes: string | null
          role_assigned: Database["public"]["Enums"]["user_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          assigned_at?: string
          assigned_by: string
          id?: string
          notes?: string | null
          role_assigned: Database["public"]["Enums"]["user_role"]
          user_id: string
        }
        Update: {
          action?: string
          assigned_at?: string
          assigned_by?: string
          id?: string
          notes?: string | null
          role_assigned?: Database["public"]["Enums"]["user_role"]
          user_id?: string
        }
        Relationships: []
      }
      schedule_participants: {
        Row: {
          attendance_history: NonNullable<Json>
          attended: boolean | null
          attended_marked_at: string | null
          attended_marked_by: string | null
          id: string
          paid_booking_id: string | null
          registered_at: string
          schedule_id: string
          self_marked_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attendance_history?: NonNullable<Json>
          attended?: boolean | null
          attended_marked_at?: string | null
          attended_marked_by?: string | null
          id?: string
          paid_booking_id?: string | null
          registered_at?: string
          schedule_id: string
          self_marked_at?: string | null
          user_id: string
        }
        Update: {
          attendance_history?: NonNullable<Json>
          attended?: boolean | null
          attended_marked_at?: string | null
          attended_marked_by?: string | null
          id?: string
          paid_booking_id?: string | null
          registered_at?: string
          schedule_id?: string
          self_marked_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "schedule_participants_paid_booking_id_fkey"
            columns: ["paid_booking_id"]
            isOneToOne: false
            referencedRelation: "paid_bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_participants_schedule_id_fkey"
            columns: ["schedule_id"]
            isOneToOne: false
            referencedRelation: "_resident_activity_visits"
            referencedColumns: ["schedule_id"]
          },
          {
            foreignKeyName: "schedule_participants_schedule_id_fkey"
            columns: ["schedule_id"]
            isOneToOne: false
            referencedRelation: "_resident_club_event_backfill_candidates"
            referencedColumns: ["schedule_id"]
          },
          {
            foreignKeyName: "schedule_participants_schedule_id_fkey"
            columns: ["schedule_id"]
            isOneToOne: false
            referencedRelation: "schedules"
            referencedColumns: ["id"]
          },
        ]
      }
      schedules: {
        Row: {
          activity_type: string
          booking_mode: string
          cancellation_terms: string | null
          cash_rub: number | null
          club_kind: string | null
          color: string | null
          created_at: string
          description: string | null
          end_time: string
          id: string
          instructor_id: string | null
          is_active: boolean | null
          location: string | null
          mastermind_group_id: string | null
          max_participants: number | null
          payment_link: string | null
          payment_qr_url: string | null
          payment_window_minutes: number
          prepay_rub: number | null
          price_total_rub: number | null
          schedule_type: Database["public"]["Enums"]["schedule_type"]
          start_time: string
          stream_id: string | null
          title: string
          updated_at: string
          week_anchor: string | null
        }
        ComputedFields: never
        Insert: {
          activity_type: string
          booking_mode?: string
          cancellation_terms?: string | null
          cash_rub?: number | null
          club_kind?: string | null
          color?: string | null
          created_at?: string
          description?: string | null
          end_time: string
          id?: string
          instructor_id?: string | null
          is_active?: boolean | null
          location?: string | null
          mastermind_group_id?: string | null
          max_participants?: number | null
          payment_link?: string | null
          payment_qr_url?: string | null
          payment_window_minutes?: number
          prepay_rub?: number | null
          price_total_rub?: number | null
          schedule_type?: Database["public"]["Enums"]["schedule_type"]
          start_time: string
          stream_id?: string | null
          title: string
          updated_at?: string
          week_anchor?: string | null
        }
        Update: {
          activity_type?: string
          booking_mode?: string
          cancellation_terms?: string | null
          cash_rub?: number | null
          club_kind?: string | null
          color?: string | null
          created_at?: string
          description?: string | null
          end_time?: string
          id?: string
          instructor_id?: string | null
          is_active?: boolean | null
          location?: string | null
          mastermind_group_id?: string | null
          max_participants?: number | null
          payment_link?: string | null
          payment_qr_url?: string | null
          payment_window_minutes?: number
          prepay_rub?: number | null
          price_total_rub?: number | null
          schedule_type?: Database["public"]["Enums"]["schedule_type"]
          start_time?: string
          stream_id?: string | null
          title?: string
          updated_at?: string
          week_anchor?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "schedules_instructor_id_fkey"
            columns: ["instructor_id"]
            isOneToOne: false
            referencedRelation: "trainers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedules_mastermind_group_id_fkey"
            columns: ["mastermind_group_id"]
            isOneToOne: false
            referencedRelation: "mastermind_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedules_stream_id_fkey"
            columns: ["stream_id"]
            isOneToOne: false
            referencedRelation: "streams"
            referencedColumns: ["id"]
          },
        ]
      }
      streams: {
        Row: {
          created_at: string
          description: string | null
          end_date: string | null
          id: string
          is_active: boolean | null
          max_participants: number | null
          name: string
          start_date: string
          stream_type: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          end_date?: string | null
          id?: string
          is_active?: boolean | null
          max_participants?: number | null
          name: string
          start_date: string
          stream_type?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          end_date?: string | null
          id?: string
          is_active?: boolean | null
          max_participants?: number | null
          name?: string
          start_date?: string
          stream_type?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      tactical_sessions: {
        Row: {
          created_at: string
          id: string
          location: string | null
          notes: string | null
          passed: boolean | null
          points_earned: number
          session_date: string
          user_id: string
          verified: boolean | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          location?: string | null
          notes?: string | null
          passed?: boolean | null
          points_earned?: number
          session_date?: string
          user_id: string
          verified?: boolean | null
          verified_by?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          location?: string | null
          notes?: string | null
          passed?: boolean | null
          points_earned?: number
          session_date?: string
          user_id?: string
          verified?: boolean | null
          verified_by?: string | null
        }
        Relationships: []
      }
      team_weekly_summaries: {
        Row: {
          captain_user_id: string
          created_at: string | null
          id: string
          raw_data: Json | null
          summary: string
          team_id: string
          week_end: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          captain_user_id: string
          created_at?: string | null
          id?: string
          raw_data?: Json | null
          summary: string
          team_id: string
          week_end: string
          week_start: string
        }
        Update: {
          captain_user_id?: string
          created_at?: string | null
          id?: string
          raw_data?: Json | null
          summary?: string
          team_id?: string
          week_end?: string
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "team_weekly_summaries_captain_user_id_fkey"
            columns: ["captain_user_id"]
            isOneToOne: false
            referencedRelation: "_resident_activity_ranks"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "team_weekly_summaries_captain_user_id_fkey"
            columns: ["captain_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "team_weekly_summaries_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "captain_teams"
            referencedColumns: ["id"]
          },
        ]
      }
      telegram_bot_logs: {
        Row: {
          created_at: string
          event_type: string
          id: string
          payload: Json | null
          telegram_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_type: string
          id?: string
          payload?: Json | null
          telegram_id?: string | null
        }
        Update: {
          created_at?: string
          event_type?: string
          id?: string
          payload?: Json | null
          telegram_id?: string | null
        }
        Relationships: []
      }
      telegram_bot_sessions: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          referral_code: string | null
          telegram_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string
          id?: string
          referral_code?: string | null
          telegram_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          referral_code?: string | null
          telegram_id?: string
        }
        Relationships: []
      }
      telegram_leads: {
        Row: {
          created_at: string
          id: string
          normalized_phone: string | null
          phone: string | null
          processed_at: string | null
          processed_by: string | null
          raw: Json | null
          referral_code: string | null
          status: string
          telegram_first_name: string | null
          telegram_id: string
          telegram_last_name: string | null
          telegram_username: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          normalized_phone?: string | null
          phone?: string | null
          processed_at?: string | null
          processed_by?: string | null
          raw?: Json | null
          referral_code?: string | null
          status?: string
          telegram_first_name?: string | null
          telegram_id: string
          telegram_last_name?: string | null
          telegram_username?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          normalized_phone?: string | null
          phone?: string | null
          processed_at?: string | null
          processed_by?: string | null
          raw?: Json | null
          referral_code?: string | null
          status?: string
          telegram_first_name?: string | null
          telegram_id?: string
          telegram_last_name?: string | null
          telegram_username?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      testimonials: {
        Row: {
          consent_date: string | null
          consent_given: boolean | null
          content: string | null
          created_at: string
          data_retention_until: string | null
          display_name: string | null
          id: string
          image_url: string | null
          is_active: boolean | null
          participant_name: string
          participant_title: string | null
          sort_order: number | null
          updated_at: string
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          consent_date?: string | null
          consent_given?: boolean | null
          content?: string | null
          created_at?: string
          data_retention_until?: string | null
          display_name?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          participant_name: string
          participant_title?: string | null
          sort_order?: number | null
          updated_at?: string
          video_url?: string | null
        }
        Update: {
          consent_date?: string | null
          consent_given?: boolean | null
          content?: string | null
          created_at?: string
          data_retention_until?: string | null
          display_name?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          participant_name?: string
          participant_title?: string | null
          sort_order?: number | null
          updated_at?: string
          video_url?: string | null
        }
        Relationships: []
      }
      totems: {
        Row: {
          created_at: string
          description: string | null
          discipline: string
          icon_color: string | null
          icon_name: string | null
          id: string
          is_active: boolean | null
          name: string
          required_attendance_percentage: number | null
          required_points: number | null
          special_requirements: Json | null
          totem_type: Database["public"]["Enums"]["totem_type"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          discipline: string
          icon_color?: string | null
          icon_name?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          required_attendance_percentage?: number | null
          required_points?: number | null
          special_requirements?: Json | null
          totem_type: Database["public"]["Enums"]["totem_type"]
        }
        Update: {
          created_at?: string
          description?: string | null
          discipline?: string
          icon_color?: string | null
          icon_name?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          required_attendance_percentage?: number | null
          required_points?: number | null
          special_requirements?: Json | null
          totem_type?: Database["public"]["Enums"]["totem_type"]
        }
        Relationships: []
      }
      traffic_light_requests: {
        Row: {
          created_at: string
          current_light: string
          id: string
          reason: string | null
          requested_by: string
          requested_light: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          team_member_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_light: string
          id?: string
          reason?: string | null
          requested_by: string
          requested_light: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          team_member_id: string
        }
        Update: {
          created_at?: string
          current_light?: string
          id?: string
          reason?: string | null
          requested_by?: string
          requested_light?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          team_member_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "traffic_light_requests_team_member_id_fkey"
            columns: ["team_member_id"]
            isOneToOne: false
            referencedRelation: "captain_team_members"
            referencedColumns: ["id"]
          },
        ]
      }
      trainers: {
        Row: {
          bio: string | null
          created_at: string
          experience: number | null
          id: string
          image_url: string | null
          is_active: boolean | null
          name: string
          quote: string | null
          role: string
          sort_order: number | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          bio?: string | null
          created_at?: string
          experience?: number | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          name: string
          quote?: string | null
          role: string
          sort_order?: number | null
          updated_at?: string | null
        }
        Update: {
          bio?: string | null
          created_at?: string
          experience?: number | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          name?: string
          quote?: string | null
          role?: string
          sort_order?: number | null
          updated_at?: string | null
        }
        Relationships: []
      }
      training_programs: {
        Row: {
          category: string
          created_at: string
          description: string | null
          difficulty_level: number | null
          duration_minutes: number | null
          id: string
          image_url: string | null
          is_active: boolean | null
          name: string
          points_reward: number | null
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          description?: string | null
          difficulty_level?: number | null
          duration_minutes?: number | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          name: string
          points_reward?: number | null
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          difficulty_level?: number | null
          duration_minutes?: number | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          name?: string
          points_reward?: number | null
        }
        Relationships: []
      }
      training_sessions: {
        Row: {
          activity_type: string | null
          created_at: string
          id: string
          multiplier: number | null
          notes: string | null
          points_earned: number | null
          program_id: string | null
          session_date: string | null
          session_type: string
          trainer_id: string | null
          user_id: string
          verified: boolean | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          activity_type?: string | null
          created_at?: string
          id?: string
          multiplier?: number | null
          notes?: string | null
          points_earned?: number | null
          program_id?: string | null
          session_date?: string | null
          session_type: string
          trainer_id?: string | null
          user_id: string
          verified?: boolean | null
          verified_by?: string | null
        }
        Update: {
          activity_type?: string | null
          created_at?: string
          id?: string
          multiplier?: number | null
          notes?: string | null
          points_earned?: number | null
          program_id?: string | null
          session_date?: string | null
          session_type?: string
          trainer_id?: string | null
          user_id?: string
          verified?: boolean | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "training_sessions_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "training_programs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_sessions_trainer_id_fkey"
            columns: ["trainer_id"]
            isOneToOne: false
            referencedRelation: "trainers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "_resident_activity_ranks"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "training_sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "training_sessions_verified_by_fkey"
            columns: ["verified_by"]
            isOneToOne: false
            referencedRelation: "trainers"
            referencedColumns: ["id"]
          },
        ]
      }
      user_achievements: {
        Row: {
          achievement_id: string
          earned_at: string | null
          id: string
          is_completed: boolean | null
          notes: string | null
          progress: number | null
          user_id: string
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          achievement_id: string
          earned_at?: string | null
          id?: string
          is_completed?: boolean | null
          notes?: string | null
          progress?: number | null
          user_id: string
          verified_by?: string | null
        }
        Update: {
          achievement_id?: string
          earned_at?: string | null
          id?: string
          is_completed?: boolean | null
          notes?: string | null
          progress?: number | null
          user_id?: string
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "user_achievements_achievement_id_fkey"
            columns: ["achievement_id"]
            isOneToOne: false
            referencedRelation: "achievements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_achievements_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "_resident_activity_ranks"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "user_achievements_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "user_achievements_verified_by_fkey"
            columns: ["verified_by"]
            isOneToOne: false
            referencedRelation: "trainers"
            referencedColumns: ["id"]
          },
        ]
      }
      user_activities: {
        Row: {
          activity_id: string
          completed_at: string
          created_at: string
          id: string
          notes: string | null
          points_earned: number | null
          user_id: string
          verified: boolean | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          activity_id: string
          completed_at?: string
          created_at?: string
          id?: string
          notes?: string | null
          points_earned?: number | null
          user_id: string
          verified?: boolean | null
          verified_by?: string | null
        }
        Update: {
          activity_id?: string
          completed_at?: string
          created_at?: string
          id?: string
          notes?: string | null
          points_earned?: number | null
          user_id?: string
          verified?: boolean | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "user_activities_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "activities"
            referencedColumns: ["id"]
          },
        ]
      }
      user_challenges: {
        Row: {
          challenge_id: string
          completed_at: string | null
          id: string
          is_completed: boolean | null
          joined_at: string | null
          points_earned: number | null
          progress: number | null
          result_data: Json | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          challenge_id: string
          completed_at?: string | null
          id?: string
          is_completed?: boolean | null
          joined_at?: string | null
          points_earned?: number | null
          progress?: number | null
          result_data?: Json | null
          user_id: string
        }
        Update: {
          challenge_id?: string
          completed_at?: string | null
          id?: string
          is_completed?: boolean | null
          joined_at?: string | null
          points_earned?: number | null
          progress?: number | null
          result_data?: Json | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_challenges_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "challenges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_challenges_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "_resident_activity_ranks"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "user_challenges_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      user_points: {
        Row: {
          bjj_points: number | null
          bjj_sessions_attended: number | null
          bjj_sessions_total: number | null
          created_at: string
          id: string
          kick_points: number | null
          kick_sessions_attended: number | null
          kick_sessions_total: number | null
          last_updated: string | null
          nutrition_points: number | null
          ofp_points: number | null
          ofp_sessions_attended: number | null
          ofp_sessions_total: number | null
          pyramid_kemp_points: number | null
          tactics_points: number | null
          total_points: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bjj_points?: number | null
          bjj_sessions_attended?: number | null
          bjj_sessions_total?: number | null
          created_at?: string
          id?: string
          kick_points?: number | null
          kick_sessions_attended?: number | null
          kick_sessions_total?: number | null
          last_updated?: string | null
          nutrition_points?: number | null
          ofp_points?: number | null
          ofp_sessions_attended?: number | null
          ofp_sessions_total?: number | null
          pyramid_kemp_points?: number | null
          tactics_points?: number | null
          total_points?: number | null
          user_id: string
        }
        Update: {
          bjj_points?: number | null
          bjj_sessions_attended?: number | null
          bjj_sessions_total?: number | null
          created_at?: string
          id?: string
          kick_points?: number | null
          kick_sessions_attended?: number | null
          kick_sessions_total?: number | null
          last_updated?: string | null
          nutrition_points?: number | null
          ofp_points?: number | null
          ofp_sessions_attended?: number | null
          ofp_sessions_total?: number | null
          pyramid_kemp_points?: number | null
          tactics_points?: number | null
          total_points?: number | null
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          assigned_at: string
          assigned_by: string | null
          id: string
          role: Database["public"]["Enums"]["user_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string
          assigned_by?: string | null
          id?: string
          role?: Database["public"]["Enums"]["user_role"]
          user_id: string
        }
        Update: {
          assigned_at?: string
          assigned_by?: string | null
          id?: string
          role?: Database["public"]["Enums"]["user_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_totems: {
        Row: {
          assigned_at: string
          assigned_by: string | null
          created_at: string
          id: string
          is_manual: boolean | null
          notes: string | null
          totem_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string
          assigned_by?: string | null
          created_at?: string
          id?: string
          is_manual?: boolean | null
          notes?: string | null
          totem_id: string
          user_id: string
        }
        Update: {
          assigned_at?: string
          assigned_by?: string | null
          created_at?: string
          id?: string
          is_manual?: boolean | null
          notes?: string | null
          totem_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_user_totems_totem"
            columns: ["totem_id"]
            isOneToOne: false
            referencedRelation: "totems"
            referencedColumns: ["id"]
          },
        ]
      }
      weekly_summaries: {
        Row: {
          created_at: string
          edited_text: string | null
          id: string
          sent_at: string | null
          status: string
          summary_text: string
          updated_at: string
          user_id: string
          week_start: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          edited_text?: string | null
          id?: string
          sent_at?: string | null
          status?: string
          summary_text: string
          updated_at?: string
          user_id: string
          week_start: string
        }
        Update: {
          created_at?: string
          edited_text?: string | null
          id?: string
          sent_at?: string | null
          status?: string
          summary_text?: string
          updated_at?: string
          user_id?: string
          week_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "weekly_summaries_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "_resident_activity_ranks"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "weekly_summaries_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      аскезы_участников: {
        Row: {
          completion_percentage: number | null
          created_at: string
          description: string | null
          duration_days: number
          end_date: string
          id: string
          is_completed: boolean | null
          name: string
          participant_id: string
          start_date: string
        }
        ComputedFields: never
        Insert: {
          completion_percentage?: number | null
          created_at?: string
          description?: string | null
          duration_days?: number
          end_date: string
          id?: string
          is_completed?: boolean | null
          name: string
          participant_id: string
          start_date: string
        }
        Update: {
          completion_percentage?: number | null
          created_at?: string
          description?: string | null
          duration_days?: number
          end_date?: string
          id?: string
          is_completed?: boolean | null
          name?: string
          participant_id?: string
          start_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "аскезы_участников_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "участники"
            referencedColumns: ["id"]
          },
        ]
      }
      кэмп_активности: {
        Row: {
          activity_date: string
          activity_type_new:
            | Database["public"]["Enums"]["activity_type_new"]
            | null
          attendance_counted: boolean | null
          auto_points: number | null
          created_at: string
          description: string | null
          id: string
          lecture_subtype: Database["public"]["Enums"]["lecture_subtype"] | null
          multiplier: number | null
          participant_id: string
          points: number
          reward_type: Database["public"]["Enums"]["reward_type"]
          shram_subtype: Database["public"]["Enums"]["shram_subtype"] | null
          training_subtype:
            | Database["public"]["Enums"]["training_subtype"]
            | null
          verified_by: string | null
          zakal_subtype: Database["public"]["Enums"]["zakal_subtype"] | null
        }
        ComputedFields: never
        Insert: {
          activity_date?: string
          activity_type_new?:
            | Database["public"]["Enums"]["activity_type_new"]
            | null
          attendance_counted?: boolean | null
          auto_points?: number | null
          created_at?: string
          description?: string | null
          id?: string
          lecture_subtype?:
            | Database["public"]["Enums"]["lecture_subtype"]
            | null
          multiplier?: number | null
          participant_id: string
          points?: number
          reward_type: Database["public"]["Enums"]["reward_type"]
          shram_subtype?: Database["public"]["Enums"]["shram_subtype"] | null
          training_subtype?:
            | Database["public"]["Enums"]["training_subtype"]
            | null
          verified_by?: string | null
          zakal_subtype?: Database["public"]["Enums"]["zakal_subtype"] | null
        }
        Update: {
          activity_date?: string
          activity_type_new?:
            | Database["public"]["Enums"]["activity_type_new"]
            | null
          attendance_counted?: boolean | null
          auto_points?: number | null
          created_at?: string
          description?: string | null
          id?: string
          lecture_subtype?:
            | Database["public"]["Enums"]["lecture_subtype"]
            | null
          multiplier?: number | null
          participant_id?: string
          points?: number
          reward_type?: Database["public"]["Enums"]["reward_type"]
          shram_subtype?: Database["public"]["Enums"]["shram_subtype"] | null
          training_subtype?:
            | Database["public"]["Enums"]["training_subtype"]
            | null
          verified_by?: string | null
          zakal_subtype?: Database["public"]["Enums"]["zakal_subtype"] | null
        }
        Relationships: [
          {
            foreignKeyName: "кэмп_активности_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "участники"
            referencedColumns: ["id"]
          },
        ]
      }
      тотемы_участников: {
        Row: {
          earned_at: string
          id: string
          participant_id: string
          requirements_met: Json | null
          totem_type: Database["public"]["Enums"]["totem_type"]
        }
        ComputedFields: never
        Insert: {
          earned_at?: string
          id?: string
          participant_id: string
          requirements_met?: Json | null
          totem_type: Database["public"]["Enums"]["totem_type"]
        }
        Update: {
          earned_at?: string
          id?: string
          participant_id?: string
          requirements_met?: Json | null
          totem_type?: Database["public"]["Enums"]["totem_type"]
        }
        Relationships: [
          {
            foreignKeyName: "тотемы_участников_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "участники"
            referencedColumns: ["id"]
          },
        ]
      }
      участники: {
        Row: {
          birth_date: string | null
          created_at: string
          email: string | null
          height_cm: number | null
          id: string
          last_name: string | null
          name: string
          points: number
          stream_id: string | null
          user_id: string | null
          weight_kg: number | null
        }
        ComputedFields: never
        Insert: {
          birth_date?: string | null
          created_at?: string
          email?: string | null
          height_cm?: number | null
          id?: string
          last_name?: string | null
          name: string
          points?: number
          stream_id?: string | null
          user_id?: string | null
          weight_kg?: number | null
        }
        Update: {
          birth_date?: string | null
          created_at?: string
          email?: string | null
          height_cm?: number | null
          id?: string
          last_name?: string | null
          name?: string
          points?: number
          stream_id?: string | null
          user_id?: string | null
          weight_kg?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "участники_stream_id_fkey"
            columns: ["stream_id"]
            isOneToOne: false
            referencedRelation: "intensive_streams"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      _resident_activity_awards: {
        Row: {
          award_kind: string | null
          coins: number | null
          created_at: string | null
          created_by: string | null
          history: Json | null
          id: string | null
          points: number | null
          reversed_at: string | null
          reversed_by: string | null
          schedule_id: string | null
          status: string | null
          updated_at: string | null
          user_id: string | null
          week_start: string | null
        }
        ComputedFields: never
        Insert: {
          award_kind?: string | null
          coins?: number | null
          created_at?: string | null
          created_by?: string | null
          history?: Json | null
          id?: string | null
          points?: number | null
          reversed_at?: string | null
          reversed_by?: string | null
          schedule_id?: string | null
          status?: string | null
          updated_at?: string | null
          user_id?: string | null
          week_start?: string | null
        }
        Update: {
          award_kind?: string | null
          coins?: number | null
          created_at?: string | null
          created_by?: string | null
          history?: Json | null
          id?: string | null
          points?: number | null
          reversed_at?: string | null
          reversed_by?: string | null
          schedule_id?: string | null
          status?: string | null
          updated_at?: string | null
          user_id?: string | null
          week_start?: string | null
        }
        Relationships: []
      }
      _resident_activity_full_weeks: {
        Row: {
          credit_week: string | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      _resident_activity_ranks: {
        Row: {
          points: number | null
          position: number | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      _resident_activity_visits: {
        Row: {
          club_kind: string | null
          credit_week: string | null
          schedule_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      _resident_club_event_backfill_candidates: {
        Row: {
          club_kind: string | null
          coins: number | null
          confirmed_by: string | null
          points: number | null
          schedule_id: string | null
          start_time: string | null
          title: string | null
          user_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      promo_offer: { Args: { p_utm: Json; p_browser: string; p_visit?: string }; Returns: PromoOffer | null }
      promo_view: { Args: { p_campaign: string; p_browser: string; p_utm: Json; p_visit?: string }; Returns: string | null }
      promo_interaction: { Args: { p_view: string; p_event: string; p_cta?: string }; Returns: boolean }
      promo_stats: { Args: { p_start: string; p_end: string }; Returns: PromoStats[] }

      get_kemp_private_leaderboard: {
        Args: Record<PropertyKey, never>
        Returns: {
          display_name: string
          rank_position: number
          total_points: number
        }[]
      }
      _resident_activity_start: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      _resident_apply_club_event_award: {
        Args: {
          p_actor: string
          p_attended: boolean
          p_origin?: string
          p_schedule_id: string
          p_user_id: string
        }
        Returns: Json
      }
      _resident_apply_training_award: {
        Args: {
          p_actor: string
          p_attended: boolean
          p_schedule_id: string
          p_user_id: string
        }
        Returns: Json
      }
      _resident_club_event_rate: {
        Args: { p_kind: string }
        Returns: {
          coins: number
          points: number
        }[]
      }
      _resident_effective_club_event_kind: {
        Args: { p_kind: string; p_schedule_id: string }
        Returns: string
      }
      _resident_week_coin_op: {
        Args: {
          p_actor: string
          p_amount: number
          p_reason: string
          p_rule_id: string
          p_user_id: string
        }
        Returns: string
      }
      accept_codex_web: { Args: Record<PropertyKey, never>; Returns: string }
      admin_adjust_coins: {
        Args: { p_amount: number; p_reason: string; p_user_id: string }
        Returns: number
      }
      admin_confirm_paid_intensive_referral: {
        Args: { p_lead_id: string; p_participant_user_id: string }
        Returns: Json
      }
      admin_confirm_referral: { Args: { p_lead_id: string }; Returns: Json }
      admin_get_paid_intensive_referral_candidate: {
        Args: { p_lead_id: string }
        Returns: Json
      }
      admin_list_coin_balances: {
        Args: Record<PropertyKey, never>
        Returns: {
          balance: number
          display_name: string
          email: string
          first_name: string
          last_name: string
          last_tx_at: string
          participant_status: string
          stream_name: string
          tx_count: number
          user_id: string
        }[]
      }
      admin_list_path_game_access_requests: {
        Args: Record<PropertyKey, never>
        Returns: {
          access_requested_at: string
          access_reviewed_at: string
          access_reviewed_by: string
          access_status: string
          access_user_id: string
          display_name: string
        }[]
      }
      admin_reverse_paid_intensive_referral: {
        Args: { p_lead_id: string; p_reason: string }
        Returns: Json
      }
      admin_review_path_game_access: {
        Args: { p_review_note?: string; p_status: string; p_user_id: string }
        Returns: Json
      }
      admin_set_approval: {
        Args: { p_approved: boolean; p_user_id: string }
        Returns: undefined
      }
      auto_cleanup_contact_submissions: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      award_coins_by_rule: {
        Args: {
          p_amount_override?: number
          p_reason?: string
          p_rule_code: string
          p_source_id?: string
          p_source_type?: string
          p_user_id: string
        }
        Returns: Json
      }
      book_schedule_session: {
        Args: { p_schedule_id: string; p_telegram_id: string }
        Returns: Json
      }
      calculate_cooper_fitness_level: {
        Args: { total_seconds: number }
        Returns: string
      }
      calculate_cooper_fitness_level_minutes: {
        Args: { total_minutes: number }
        Returns: string
      }
      calculate_participant_rating: {
        Args: { p_stream_id: string; p_user_id: string }
        Returns: number
      }
      calculate_team_rating: { Args: { p_team_id: string }; Returns: number }
      challenge_checkin_web: { Args: { p_challenge_id: string }; Returns: Json }
      check_in_activity: {
        Args: { p_activity_type: string; p_telegram_id: string }
        Returns: Json
      }
      check_in_activity_web: {
        Args: { p_activity_type: string }
        Returns: Json
      }
      checkin_ascetic: {
        Args: { p_ascetic_id: string; p_telegram_id: string }
        Returns: Json
      }
      checkin_ascetic_web: { Args: { p_ascetic_id: string }; Returns: Json }
      claim_mastermind_push_reminders: {
        Args: { p_today?: string }
        Returns: {
          deadline: string
          reminder_id: string
          reminder_kind: string
          task_title: string
          user_id: string
        }[]
      }
      cleanup_expired_sessions: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      cleanup_old_audit_logs: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      club_recurring_can_manage: {
        Args: { p_user_id: string }
        Returns: boolean
      }
      club_recurring_clean_location: {
        Args: { p_location: string }
        Returns: string
      }
      club_recurring_normalize_location: {
        Args: { p_location: string }
        Returns: string
      }
      club_recurring_occurrence_key: {
        Args: {
          p_end: string
          p_kind: string
          p_location: string
          p_start: string
        }
        Returns: string
      }
      club_recurring_plan_dates: {
        Args: {
          p_first_date: string
          p_frequency: string
          p_until_date: string
        }
        Returns: {
          occurrence_date: string
          skipped_month: string
        }[]
      }
      club_recurring_series_preview: {
        Args: {
          p_end_time: string
          p_frequency: string
          p_location: string
          p_start_date: string
          p_start_time: string
          p_title: string
          p_until_date: string
        }
        Returns: Json
      }
      club_recurring_series_save: {
        Args: {
          p_color: string
          p_description: string
          p_end_time: string
          p_frequency: string
          p_location: string
          p_start_date: string
          p_start_time: string
          p_title: string
          p_until_date: string
        }
        Returns: Json
      }
      club_recurring_training_kind: {
        Args: { p_title: string }
        Returns: string
      }
      club_week_start: {
        Args: { p_anchor: string; p_start: string }
        Returns: string
      }
      complete_mastermind_task_web: {
        Args: { p_comment?: string; p_file_url?: string; p_task_id: string }
        Returns: Json
      }
      confirm_referral_lead: { Args: { _lead_id: string }; Returns: undefined }
      create_mastermind_task_web: {
        Args: { p_deadline?: string; p_description?: string; p_title: string }
        Returns: Json
      }
      create_mastermind_track_task_web: {
        Args: {
          p_deadline?: string
          p_description?: string
          p_title: string
          p_track_id: string
        }
        Returns: Json
      }
      create_reward_request: {
        Args: { p_reward_id: string; p_user_comment?: string }
        Returns: string
      }
      decrypt_phone: { Args: { encrypted_phone: string }; Returns: string }
      encrypt_phone: { Args: { phone_text: string }; Returns: string }
      enhanced_contact_rate_limit: {
        Args: { p_ip_address?: unknown }
        Returns: boolean
      }
      enhanced_rate_limit_check: {
        Args: { p_action?: string; p_ip_address?: unknown }
        Returns: boolean
      }
      enroll_application: {
        Args: {
          p_new_status?: Database["public"]["Enums"]["participant_status_type"]
          p_stream_id: string
          p_submission_id: string
          p_user_id?: string
        }
        Returns: Json
      }
      ensure_referral_code: { Args: { _user_id: string }; Returns: string }
      founder_cancel_event_web: {
        Args: { p_schedule_id: string }
        Returns: Json
      }
      founder_confirm_attendance: {
        Args: { p_marks: Json; p_schedule_id: string }
        Returns: Json
      }
      founder_get_event_attendance: {
        Args: { p_schedule_id: string }
        Returns: Json
      }
      founder_set_event_kind: {
        Args: {
          p_club_kind: string
          p_schedule_id: string
          p_week_anchor?: string
        }
        Returns: Json
      }
      generate_telegram_link_code: {
        Args: { p_user_id: string }
        Returns: Json
      }
      get_ascetic_for_user: { Args: { p_telegram_id: string }; Returns: Json }
      get_ascetic_web: { Args: Record<PropertyKey, never>; Returns: Json }
      get_broadcast_audience: {
        Args: { filter_json: Json }
        Returns: {
          total_count: number
          user_ids: string[]
        }[]
      }
      get_challenges_web: { Args: Record<PropertyKey, never>; Returns: Json }
      get_checkpoint_web: {
        Args: { p_checkpoint_type?: string }
        Returns: Json
      }
      get_homework_for_user: { Args: { p_telegram_id: string }; Returns: Json }
      get_homework_web: { Args: Record<PropertyKey, never>; Returns: Json }
      get_intensive_history_web: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_journal_for_user: {
        Args: { p_date?: string; p_telegram_id: string }
        Returns: Json
      }
      get_journal_web: { Args: { p_date?: string }; Returns: Json }
      get_mastermind_group_progress_web: {
        Args: { p_track_id: string }
        Returns: Json
      }
      get_mastermind_summary: { Args: { p_user_id: string }; Returns: Json }
      get_mastermind_web: { Args: { p_group_id?: string }; Returns: Json }
      get_participant_full_state: { Args: { p_user_id: string }; Returns: Json }
      get_participant_full_state_by_telegram: {
        Args: { p_telegram_id: string }
        Returns: Json
      }
      get_participant_timeline: {
        Args: { _user_id: string }
        Returns: {
          actor_id: string
          event_time: string
          event_type: string
          payload: Json
        }[]
      }
      get_path_game_access_state: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_profile_for_user: { Args: { p_telegram_id: string }; Returns: Json }
      get_profile_web: { Args: Record<PropertyKey, never>; Returns: Json }
      get_public_rating_breakdown: {
        Args: { p_user_ids: string[] }
        Returns: {
          category: string
          points: number
          user_id: string
        }[]
      }
      get_pyramid_for_user: { Args: { p_telegram_id: string }; Returns: Json }
      get_pyramid_web: { Args: Record<PropertyKey, never>; Returns: Json }
      get_rating_for_user: { Args: { p_telegram_id: string }; Returns: Json }
      get_rating_web: { Args: Record<PropertyKey, never>; Returns: Json }
      get_resident_activity_dashboard_web: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_resident_activity_rating_web: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_resident_activity_rewards_web: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_resident_activity_schedule_history_web: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_resident_checkins_web: { Args: { p_weeks?: number }; Returns: Json }
      get_resident_dashboard_web: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_resident_rating_web: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_resident_referral_summary_web: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_resident_rewards_web: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_resident_schedule_history_web: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      get_rules_for_user: {
        Args: { p_user_id: string }
        Returns: {
          content: string
          doc_type: string
          file_url: string
          title: string
        }[]
      }
      get_rules_web: { Args: Record<PropertyKey, never>; Returns: Json }
      get_schedule_for_user: {
        Args: { p_days?: number; p_from?: string; p_telegram_id: string }
        Returns: Json
      }
      get_schedule_web: {
        Args: { p_days?: number; p_from?: string }
        Returns: Json
      }
      get_shop_web: { Args: Record<PropertyKey, never>; Returns: Json }
      get_stream_team_ratings: {
        Args: { p_stream_id: string }
        Returns: {
          captain_name: string
          completed_count: number
          members_count: number
          team_id: string
          team_name: string
          team_rating: number
        }[]
      }
      get_user_coin_balance: { Args: { p_user_id: string }; Returns: number }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["user_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: { _user_id: string }; Returns: boolean }
      is_captain: { Args: { p_user_id: string }; Returns: boolean }
      is_club_resident: { Args: { _user_id: string }; Returns: boolean }
      is_kemp_founder: { Args: { p_uid: string }; Returns: boolean }
      is_mastermind_group_member: {
        Args: { _group_id: string; _user_id: string }
        Returns: boolean
      }
      is_public_participant: { Args: { _user_id: string }; Returns: boolean }
      is_super_admin: { Args: { _user_id: string }; Returns: boolean }
      link_or_create_telegram_profile: {
        Args: {
          p_phone?: string
          p_referral_code?: string
          p_telegram_first_name?: string
          p_telegram_id: string
          p_telegram_last_name?: string
          p_telegram_username?: string
        }
        Returns: Json
      }
      link_telegram_lead_to_profile: {
        Args: { p_lead_id: string; p_profile_id: string }
        Returns: Json
      }
      link_telegram_profile: {
        Args: {
          p_link_code: string
          p_telegram_first_name?: string
          p_telegram_id: string
          p_telegram_last_name?: string
          p_telegram_photo_url?: string
          p_telegram_username?: string
        }
        Returns: Json
      }
      log_security_access: {
        Args: { p_action: string; p_record_id?: string; p_table_name?: string }
        Returns: undefined
      }
      log_security_event: {
        Args: { details?: Json; event_type: string; user_id_param?: string }
        Returns: undefined
      }
      mask_email_secure: { Args: { email_address: string }; Returns: string }
      mask_participant_name: { Args: { full_name: string }; Returns: string }
      mask_phone_number: { Args: { phone_number: string }; Returns: string }
      mask_phone_secure: { Args: { phone_number: string }; Returns: string }
      mastermind_checkin_web: { Args: { p_meeting_id: string }; Returns: Json }
      normalize_phone: { Args: { p_phone: string }; Returns: string }
      paid_booking_cancel_own: { Args: { p_booking_id: string }; Returns: Json }
      paid_booking_create_hold: {
        Args: { p_idempotency_key: string; p_schedule_id: string }
        Returns: Json
      }
      paid_booking_decide: {
        Args: { p_booking_id: string; p_note?: string; p_received: boolean }
        Returns: Json
      }
      paid_booking_founder_cancel: {
        Args: { p_booking_id: string; p_note: string; p_refund_due: boolean }
        Returns: Json
      }
      paid_booking_mark_cash: {
        Args: {
          p_amount_rub: number
          p_booking_id: string
          p_request_key: string
        }
        Returns: Json
      }
      paid_booking_mark_refunded: {
        Args: {
          p_amount_rub: number
          p_booking_id: string
          p_note: string
          p_request_key: string
        }
        Returns: Json
      }
      paid_booking_money: {
        Args: { p_booking_id: string }
        Returns: Record<string, unknown>
      }
      paid_booking_record_late_payment: {
        Args: {
          p_amount_rub: number
          p_booking_id: string
          p_note: string
          p_request_key: string
        }
        Returns: Json
      }
      paid_booking_report_paid: {
        Args: { p_booking_id: string }
        Returns: Json
      }
      paid_bookings_admin_list: {
        Args: { p_schedule_id: string }
        Returns: Json
      }
      paid_event_save: {
        Args: {
          p_cancellation_terms: string
          p_cash_rub: number
          p_color: string
          p_description: string
          p_end: string
          p_location: string
          p_mastermind_group_id: string
          p_max_participants: number
          p_mode: string
          p_payment_link: string
          p_payment_qr_url: string
          p_payment_window_minutes: number
          p_prepay_rub: number
          p_price_total_rub: number
          p_schedule_id: string
          p_start: string
          p_title: string
        }
        Returns: Json
      }
      paid_event_settings_save: {
        Args: {
          p_cancellation_terms: string
          p_cash_rub: number
          p_max_participants: number
          p_mode: string
          p_payment_link: string
          p_payment_qr_url: string
          p_payment_window_minutes: number
          p_prepay_rub: number
          p_price_total_rub: number
          p_schedule_id: string
        }
        Returns: Json
      }
      paid_events_web: { Args: Record<PropertyKey, never>; Returns: Json }
      paid_expire_stale_holds: {
        Args: { p_schedule_id: string }
        Returns: undefined
      }
      paid_seats_used: { Args: { p_schedule_id: string }; Returns: number }
      purchase_reward_web: {
        Args: { p_reward_id: string; p_user_comment?: string }
        Returns: Json
      }
      recalculate_all_ranks: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      recalculate_stream_ratings: {
        Args: { p_stream_id: string }
        Returns: undefined
      }
      register_for_event_web: { Args: { p_schedule_id: string }; Returns: Json }
      request_attendance_web: { Args: { p_schedule_id: string }; Returns: Json }
      request_path_game_access: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      review_homework_submission: {
        Args: {
          p_admin_comment?: string
          p_status: string
          p_submission_id: string
        }
        Returns: undefined
      }
      review_reward_request: {
        Args: {
          p_admin_comment?: string
          p_new_status: string
          p_request_id: string
        }
        Returns: undefined
      }
      save_checkpoint_web: {
        Args: { p_checkpoint_type: string; p_data: Json }
        Returns: Json
      }
      save_journal_entry: {
        Args: {
          p_answers: Json
          p_day_type: string
          p_emotions: Json
          p_entry_date: string
          p_telegram_id: string
        }
        Returns: Json
      }
      save_journal_web: {
        Args: {
          p_answers: Json
          p_day_type: string
          p_emotions: Json
          p_entry_date: string
        }
        Returns: Json
      }
      save_mastermind_goal_web: {
        Args: { p_goal: string; p_outcome?: string; p_track_id: string }
        Returns: Json
      }
      save_mastermind_track_plan_web: {
        Args: {
          p_goal: string
          p_outcome?: string
          p_plan?: string
          p_request?: string
          p_track_id: string
        }
        Returns: Json
      }
      server_challenge_checkin: {
        Args: { p_challenge_id: string; p_user_id: string }
        Returns: Json
      }
      server_complete_mastermind_task: {
        Args: {
          p_comment?: string
          p_file_url?: string
          p_task_id: string
          p_user_id: string
        }
        Returns: Json
      }
      server_create_mastermind_task: {
        Args: {
          p_deadline?: string
          p_description?: string
          p_title: string
          p_user_id: string
        }
        Returns: Json
      }
      server_create_reward_request: {
        Args: {
          p_reward_id: string
          p_user_comment?: string
          p_user_id: string
        }
        Returns: string
      }
      server_register_for_event: {
        Args: { p_schedule_id: string; p_user_id: string }
        Returns: Json
      }
      server_submit_mastermind_entry: {
        Args: { p_my_tasks?: string; p_summary: string; p_user_id: string }
        Returns: Json
      }
      server_unregister_from_event: {
        Args: { p_schedule_id: string; p_user_id: string }
        Returns: Json
      }
      set_resident_goal_web: { Args: { p_reward_id: string }; Returns: Json }
      submit_homework:
        | {
            Args: {
              p_assignment_id: string
              p_content: string
              p_telegram_id: string
            }
            Returns: Json
          }
        | {
            Args: {
              p_assignment_id: string
              p_content: string
              p_file_url?: string
              p_telegram_id: string
            }
            Returns: Json
          }
      submit_homework_web: {
        Args: {
          p_assignment_id: string
          p_content: string
          p_file_url?: string
        }
        Returns: Json
      }
      submit_mastermind_entry_web: {
        Args: { p_my_tasks?: string; p_summary: string }
        Returns: Json
      }
      submit_mastermind_track_entry_web: {
        Args: { p_my_tasks?: string; p_summary: string; p_track_id: string }
        Returns: Json
      }
      submit_resident_referral: {
        Args: {
          p_code: string
          p_comment: string
          p_name: string
          p_phone: string
          p_telegram: string
        }
        Returns: undefined
      }
      take_ascetic: {
        Args: { p_telegram_id: string; p_text: string }
        Returns: Json
      }
      take_ascetic_web: { Args: { p_text: string }; Returns: Json }
      unlink_telegram_profile: {
        Args: { p_user_id: string }
        Returns: undefined
      }
      unregister_from_event_web: {
        Args: { p_schedule_id: string }
        Returns: Json
      }
      update_avatar_for_user: {
        Args: { p_avatar_url: string; p_telegram_id: string }
        Returns: Json
      }
      update_avatar_web: { Args: { p_avatar_url: string }; Returns: Json }
      update_participant_status: {
        Args: {
          p_new_status: Database["public"]["Enums"]["participant_status_type"]
          p_user_id: string
        }
        Returns: undefined
      }
      update_profile_for_user: {
        Args: {
          p_date_of_birth: string
          p_height_cm: number
          p_telegram_id: string
          p_weight_kg: number
        }
        Returns: Json
      }
      update_profile_web: {
        Args: {
          p_date_of_birth: string
          p_height_cm: number
          p_weight_kg: number
        }
        Returns: Json
      }
      update_user_leaderboard: {
        Args: { user_uuid: string }
        Returns: undefined
      }
      validate_audit_log_entry: {
        Args: { p_action: string; p_table_name: string; p_user_id?: string }
        Returns: boolean
      }
      validate_contact_submission: {
        Args: {
          p_course: string
          p_name: string
          p_phone: string
          p_social?: string
        }
        Returns: boolean
      }
      validate_referral_code: {
        Args: { p_code: string }
        Returns: {
          user_id: string
        }[]
      }
    }
    Enums: {
      activity_type:
        | "training_bjj"
        | "training_kick"
        | "training_ofp"
        | "lecture"
        | "homework"
        | "crash_test_bjj"
        | "crash_test_kick"
        | "hero_race"
        | "tactics"
        | "ascetic_challenge"
      activity_type_new:
        | "training"
        | "lecture"
        | "homework"
        | "crash_test_bjj"
        | "crash_test_kick"
        | "heroes_race"
        | "tactics"
        | "ascetic"
      app_role: "admin" | "user" | "captain"
      journal_day_type: "weekday" | "saturday" | "sunday"
      lecture_subtype:
        | "kemp"
        | "nutrition"
        | "psychology"
        | "philosophy"
        | "leadership"
        | "tactics"
      participant_status_type:
        | "intensive_active"
        | "intensive_completed"
        | "club_resident"
        | "alumni"
        | "inactive"
        | "intensive_failed"
        | "trial_visit"
        | "intensive_dropped"
      reward_type: "zakal" | "gran" | "shram"
      schedule_type: "intensive" | "club"
      shram_subtype: "bjj" | "kick" | "ofp" | "tactics"
      totem_type:
        | "snake"
        | "paw"
        | "hammer"
        | "star"
        | "sprout"
        | "compass"
        | "monk"
        | "blade"
        | "lighthouse"
        | "bear"
      training_subtype: "bjj" | "kick" | "ofp"
      user_role: "user" | "admin" | "super_admin" | "trainer" | "captain"
      zakal_subtype: "bjj" | "kick" | "ofp"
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
      activity_type: [
        "training_bjj",
        "training_kick",
        "training_ofp",
        "lecture",
        "homework",
        "crash_test_bjj",
        "crash_test_kick",
        "hero_race",
        "tactics",
        "ascetic_challenge",
      ],
      activity_type_new: [
        "training",
        "lecture",
        "homework",
        "crash_test_bjj",
        "crash_test_kick",
        "heroes_race",
        "tactics",
        "ascetic",
      ],
      app_role: ["admin", "user", "captain"],
      journal_day_type: ["weekday", "saturday", "sunday"],
      lecture_subtype: [
        "kemp",
        "nutrition",
        "psychology",
        "philosophy",
        "leadership",
        "tactics",
      ],
      participant_status_type: [
        "intensive_active",
        "intensive_completed",
        "club_resident",
        "alumni",
        "inactive",
        "intensive_failed",
        "trial_visit",
        "intensive_dropped",
      ],
      reward_type: ["zakal", "gran", "shram"],
      schedule_type: ["intensive", "club"],
      shram_subtype: ["bjj", "kick", "ofp", "tactics"],
      totem_type: [
        "snake",
        "paw",
        "hammer",
        "star",
        "sprout",
        "compass",
        "monk",
        "blade",
        "lighthouse",
        "bear",
      ],
      training_subtype: ["bjj", "kick", "ofp"],
      user_role: ["user", "admin", "super_admin", "trainer", "captain"],
      zakal_subtype: ["bjj", "kick", "ofp"],
    },
  },
} as const
