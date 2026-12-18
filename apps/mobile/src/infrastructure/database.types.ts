
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "activity_event": {
                  Row: {
                    "actor_id": string | null,"created_at": string,"for_user": string | null,"id": string,"is_money": boolean,"payload": NonNullable<Json>,"project_id": string,"subject_id": string,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id"?: string | null,"created_at"?: string,"for_user"?: string | null,"id"?: string,"is_money"?: boolean,"payload": NonNullable<Json>,"project_id": string,"subject_id": string,"type": string
                  }
                  Update: {
                    "actor_id"?: string | null,"created_at"?: string,"for_user"?: string | null,"id"?: string,"is_money"?: boolean,"payload"?: NonNullable<Json>,"project_id"?: string,"subject_id"?: string,"type"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "activity_event_actor_id_fkey"
      columns: ["actor_id"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "activity_event_for_user_fkey"
      columns: ["for_user"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "activity_event_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "project"
      referencedColumns: ["id"]
    }
                  ]
                },"budget_alert": {
                  Row: {
                    "budget_kobo": number,"created_at": string,"id": string,"project_id": string,"spent_kobo": number,"stage_id": string | null,"threshold": number
                  }
                  ComputedFields: never
                  Insert: {
                    "budget_kobo": number,"created_at"?: string,"id"?: string,"project_id": string,"spent_kobo": number,"stage_id"?: string | null,"threshold": number
                  }
                  Update: {
                    "budget_kobo"?: number,"created_at"?: string,"id"?: string,"project_id"?: string,"spent_kobo"?: number,"stage_id"?: string | null,"threshold"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "budget_alert_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "project"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "budget_alert_stage_id_fkey"
      columns: ["stage_id"]
isOneToOne: false
      referencedRelation: "stage"
      referencedColumns: ["id"]
    }
                  ]
                },"budget_note": {
                  Row: {
                    "amount_kobo": number | null,"author_id": string,"body": string | null,"created_at": string,"id": string,"kind": string,"project_id": string,"stage_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_kobo"?: number | null,"author_id"?: string,"body"?: string | null,"created_at"?: string,"id"?: string,"kind": string,"project_id": string,"stage_id": string
                  }
                  Update: {
                    "amount_kobo"?: number | null,"author_id"?: string,"body"?: string | null,"created_at"?: string,"id"?: string,"kind"?: string,"project_id"?: string,"stage_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "budget_note_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "budget_note_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "project"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "budget_note_stage_id_fkey"
      columns: ["stage_id"]
isOneToOne: false
      referencedRelation: "stage"
      referencedColumns: ["id"]
    }
                  ]
                },"checklist_item": {
                  Row: {
                    "created_at": string,"id": string,"label": string,"position": number,"project_id": string,"stage_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"label": string,"position": number,"project_id": string,"stage_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"label"?: string,"position"?: number,"project_id"?: string,"stage_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "checklist_item_stage_id_project_id_fkey"
      columns: ["stage_id","project_id"]
isOneToOne: false
      referencedRelation: "stage"
      referencedColumns: ["id","project_id"]
    }
                  ]
                },"checklist_result": {
                  Row: {
                    "checklist_item_id": string,"created_at": string,"evidence_id": string | null,"id": string,"note": string | null,"project_id": string,"recorded_by": string,"result": string
                  }
                  ComputedFields: never
                  Insert: {
                    "checklist_item_id": string,"created_at"?: string,"evidence_id"?: string | null,"id"?: string,"note"?: string | null,"project_id": string,"recorded_by"?: string,"result": string
                  }
                  Update: {
                    "checklist_item_id"?: string,"created_at"?: string,"evidence_id"?: string | null,"id"?: string,"note"?: string | null,"project_id"?: string,"recorded_by"?: string,"result"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "checklist_result_checklist_item_id_project_id_fkey"
      columns: ["checklist_item_id","project_id"]
isOneToOne: false
      referencedRelation: "checklist_item"
      referencedColumns: ["id","project_id"]
    },{
      foreignKeyName: "checklist_result_evidence_id_project_id_fkey"
      columns: ["evidence_id","project_id"]
isOneToOne: false
      referencedRelation: "evidence"
      referencedColumns: ["id","project_id"]
    },{
      foreignKeyName: "checklist_result_recorded_by_fkey"
      columns: ["recorded_by"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    }
                  ]
                },"decision": {
                  Row: {
                    "created_at": string,"decided_by": string,"evidence_id": string | null,"id": string,"outcome": string,"project_id": string,"reason": string | null,"submission_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"decided_by"?: string,"evidence_id"?: string | null,"id"?: string,"outcome": string,"project_id": string,"reason"?: string | null,"submission_id": string
                  }
                  Update: {
                    "created_at"?: string,"decided_by"?: string,"evidence_id"?: string | null,"id"?: string,"outcome"?: string,"project_id"?: string,"reason"?: string | null,"submission_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "decision_decided_by_fkey"
      columns: ["decided_by"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "decision_evidence_id_project_id_fkey"
      columns: ["evidence_id","project_id"]
isOneToOne: false
      referencedRelation: "evidence"
      referencedColumns: ["id","project_id"]
    },{
      foreignKeyName: "decision_submission_id_project_id_fkey"
      columns: ["submission_id","project_id"]
isOneToOne: false
      referencedRelation: "submission"
      referencedColumns: ["id","project_id"]
    }
                  ]
                },"default_stage": {
                  Row: {
                    "checklist": (string)[],"name": string,"position": number
                  }
                  ComputedFields: never
                  Insert: {
                    "checklist": (string)[],"name": string,"position": number
                  }
                  Update: {
                    "checklist"?: (string)[],"name"?: string,"position"?: number
                  }
                  Relationships: [
                    
                  ]
                },"document": {
                  Row: {
                    "created_at": string,"file_path": string,"id": string,"project_id": string,"type": string,"uploaded_by": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"file_path": string,"id"?: string,"project_id": string,"type": string,"uploaded_by"?: string,"version"?: number
                  }
                  Update: {
                    "created_at"?: string,"file_path"?: string,"id"?: string,"project_id"?: string,"type"?: string,"uploaded_by"?: string,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "document_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "project"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "document_uploaded_by_fkey"
      columns: ["uploaded_by"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    }
                  ]
                },"document_access": {
                  Row: {
                    "allowed": boolean,"project_id": string,"set_at": string,"set_by": string,"type": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "allowed": boolean,"project_id": string,"set_at"?: string,"set_by"?: string,"type": string,"user_id": string
                  }
                  Update: {
                    "allowed"?: boolean,"project_id"?: string,"set_at"?: string,"set_by"?: string,"type"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "document_access_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "project"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "document_access_set_by_fkey"
      columns: ["set_by"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "document_access_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    }
                  ]
                },"document_request": {
                  Row: {
                    "created_at": string,"decided_at": string | null,"id": string,"project_id": string,"state": string,"type": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"decided_at"?: string | null,"id"?: string,"project_id": string,"state"?: string,"type": string,"user_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"decided_at"?: string | null,"id"?: string,"project_id"?: string,"state"?: string,"type"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "document_request_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "project"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "document_request_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    }
                  ]
                },"document_review": {
                  Row: {
                    "created_at": string,"decision": string,"document_id": string,"id": string,"note": string | null,"project_id": string,"reviewer_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"decision": string,"document_id": string,"id"?: string,"note"?: string | null,"project_id": string,"reviewer_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"decision"?: string,"document_id"?: string,"id"?: string,"note"?: string | null,"project_id"?: string,"reviewer_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "document_review_document_id_fkey"
      columns: ["document_id"]
isOneToOne: true
      referencedRelation: "document"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "document_review_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "project"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "document_review_reviewer_id_fkey"
      columns: ["reviewer_id"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    }
                  ]
                },"document_view": {
                  Row: {
                    "document_id": string,"id": string,"viewed_at": string,"viewer_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "document_id": string,"id"?: string,"viewed_at"?: string,"viewer_id": string
                  }
                  Update: {
                    "document_id"?: string,"id"?: string,"viewed_at"?: string,"viewer_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "document_view_document_id_fkey"
      columns: ["document_id"]
isOneToOne: false
      referencedRelation: "document"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "document_view_viewer_id_fkey"
      columns: ["viewer_id"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    }
                  ]
                },"evidence": {
                  Row: {
                    "accuracy_m": number | null,"author_id": string,"captured_at": string,"checklist_item_id": string | null,"created_at": string,"distance_m": number | null,"id": string,"kind": string,"lat": number,"lng": number,"media_path": string,"note": string | null,"original_path": string | null,"project_id": string,"removed_at": string | null,"stage_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "accuracy_m"?: number | null,"author_id"?: string,"captured_at": string,"checklist_item_id"?: string | null,"created_at"?: string,"distance_m"?: number | null,"id"?: string,"kind": string,"lat": number,"lng": number,"media_path": string,"note"?: string | null,"original_path"?: string | null,"project_id": string,"removed_at"?: string | null,"stage_id"?: string | null
                  }
                  Update: {
                    "accuracy_m"?: number | null,"author_id"?: string,"captured_at"?: string,"checklist_item_id"?: string | null,"created_at"?: string,"distance_m"?: number | null,"id"?: string,"kind"?: string,"lat"?: number,"lng"?: number,"media_path"?: string,"note"?: string | null,"original_path"?: string | null,"project_id"?: string,"removed_at"?: string | null,"stage_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "evidence_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "evidence_checklist_item_id_project_id_fkey"
      columns: ["checklist_item_id","project_id"]
isOneToOne: false
      referencedRelation: "checklist_item"
      referencedColumns: ["id","project_id"]
    },{
      foreignKeyName: "evidence_stage_id_project_id_fkey"
      columns: ["stage_id","project_id"]
isOneToOne: false
      referencedRelation: "stage"
      referencedColumns: ["id","project_id"]
    }
                  ]
                },"expense": {
                  Row: {
                    "amount_kobo": number,"category": string,"created_at": string,"description": string | null,"id": string,"project_id": string,"reason": string | null,"receipt_evidence_id": string | null,"recorded_by": string,"reverses_id": string | null,"stage_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_kobo": number,"category": string,"created_at"?: string,"description"?: string | null,"id"?: string,"project_id": string,"reason"?: string | null,"receipt_evidence_id"?: string | null,"recorded_by"?: string,"reverses_id"?: string | null,"stage_id": string
                  }
                  Update: {
                    "amount_kobo"?: number,"category"?: string,"created_at"?: string,"description"?: string | null,"id"?: string,"project_id"?: string,"reason"?: string | null,"receipt_evidence_id"?: string | null,"recorded_by"?: string,"reverses_id"?: string | null,"stage_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "expense_receipt_evidence_id_project_id_fkey"
      columns: ["receipt_evidence_id","project_id"]
isOneToOne: false
      referencedRelation: "evidence"
      referencedColumns: ["id","project_id"]
    },{
      foreignKeyName: "expense_recorded_by_fkey"
      columns: ["recorded_by"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "expense_reverses_id_fkey"
      columns: ["reverses_id"]
isOneToOne: true
      referencedRelation: "expense"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "expense_stage_id_project_id_fkey"
      columns: ["stage_id","project_id"]
isOneToOne: false
      referencedRelation: "stage"
      referencedColumns: ["id","project_id"]
    }
                  ]
                },"invite": {
                  Row: {
                    "accepted_at": string | null,"cancelled_at": string | null,"created_at": string,"expires_at": string,"id": string,"invited_by": string,"phone": string,"project_id": string,"role": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string | null,"cancelled_at"?: string | null,"created_at"?: string,"expires_at"?: string,"id"?: string,"invited_by"?: string,"phone": string,"project_id": string,"role": string
                  }
                  Update: {
                    "accepted_at"?: string | null,"cancelled_at"?: string | null,"created_at"?: string,"expires_at"?: string,"id"?: string,"invited_by"?: string,"phone"?: string,"project_id"?: string,"role"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "invite_invited_by_fkey"
      columns: ["invited_by"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invite_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "project"
      referencedColumns: ["id"]
    }
                  ]
                },"issue": {
                  Row: {
                    "checklist_result_id": string | null,"created_at": string,"description": string | null,"id": string,"project_id": string,"raised_by": string,"stage_id": string,"status": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "checklist_result_id"?: string | null,"created_at"?: string,"description"?: string | null,"id"?: string,"project_id": string,"raised_by"?: string,"stage_id": string,"status"?: string,"title": string
                  }
                  Update: {
                    "checklist_result_id"?: string | null,"created_at"?: string,"description"?: string | null,"id"?: string,"project_id"?: string,"raised_by"?: string,"stage_id"?: string,"status"?: string,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "issue_checklist_result_id_fkey"
      columns: ["checklist_result_id"]
isOneToOne: true
      referencedRelation: "checklist_result"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "issue_raised_by_fkey"
      columns: ["raised_by"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "issue_stage_id_project_id_fkey"
      columns: ["stage_id","project_id"]
isOneToOne: false
      referencedRelation: "stage"
      referencedColumns: ["id","project_id"]
    }
                  ]
                },"issue_update": {
                  Row: {
                    "action": string,"author_id": string,"created_at": string,"evidence_id": string | null,"id": string,"issue_id": string,"note": string | null,"project_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"author_id"?: string,"created_at"?: string,"evidence_id"?: string | null,"id"?: string,"issue_id": string,"note"?: string | null,"project_id": string
                  }
                  Update: {
                    "action"?: string,"author_id"?: string,"created_at"?: string,"evidence_id"?: string | null,"id"?: string,"issue_id"?: string,"note"?: string | null,"project_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "issue_update_author_id_fkey"
      columns: ["author_id"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "issue_update_evidence_id_project_id_fkey"
      columns: ["evidence_id","project_id"]
isOneToOne: false
      referencedRelation: "evidence"
      referencedColumns: ["id","project_id"]
    },{
      foreignKeyName: "issue_update_issue_id_project_id_fkey"
      columns: ["issue_id","project_id"]
isOneToOne: false
      referencedRelation: "issue"
      referencedColumns: ["id","project_id"]
    }
                  ]
                },"membership": {
                  Row: {
                    "can_see_documents": boolean,"can_see_money": boolean,"created_at": string,"ended_at": string | null,"id": string,"organization_id": string | null,"project_id": string,"role": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "can_see_documents"?: boolean,"can_see_money"?: boolean,"created_at"?: string,"ended_at"?: string | null,"id"?: string,"organization_id"?: string | null,"project_id": string,"role": string,"user_id": string
                  }
                  Update: {
                    "can_see_documents"?: boolean,"can_see_money"?: boolean,"created_at"?: string,"ended_at"?: string | null,"id"?: string,"organization_id"?: string | null,"project_id"?: string,"role"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "membership_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organization"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "membership_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "project"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "membership_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    }
                  ]
                },"organization": {
                  Row: {
                    "created_at": string,"created_by": string,"id": string,"name": string,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by"?: string,"id"?: string,"name": string,"type": string
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string,"id"?: string,"name"?: string,"type"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "organization_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    }
                  ]
                },"organization_member": {
                  Row: {
                    "created_at": string,"ended_at": string | null,"id": string,"organization_id": string,"role": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"ended_at"?: string | null,"id"?: string,"organization_id": string,"role": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"ended_at"?: string | null,"id"?: string,"organization_id"?: string,"role"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "organization_member_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organization"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "organization_member_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    }
                  ]
                },"payment": {
                  Row: {
                    "amount_kobo": number,"contractor_status": string,"created_at": string,"dispute_reason": string | null,"id": string,"note": string | null,"paid_to": string,"project_id": string,"reason": string | null,"recorded_by": string,"responded_at": string | null,"reverses_id": string | null,"stage_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_kobo": number,"contractor_status"?: string,"created_at"?: string,"dispute_reason"?: string | null,"id"?: string,"note"?: string | null,"paid_to": string,"project_id": string,"reason"?: string | null,"recorded_by"?: string,"responded_at"?: string | null,"reverses_id"?: string | null,"stage_id"?: string | null
                  }
                  Update: {
                    "amount_kobo"?: number,"contractor_status"?: string,"created_at"?: string,"dispute_reason"?: string | null,"id"?: string,"note"?: string | null,"paid_to"?: string,"project_id"?: string,"reason"?: string | null,"recorded_by"?: string,"responded_at"?: string | null,"reverses_id"?: string | null,"stage_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "payment_paid_to_fkey"
      columns: ["paid_to"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payment_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "project"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payment_recorded_by_fkey"
      columns: ["recorded_by"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payment_reverses_id_fkey"
      columns: ["reverses_id"]
isOneToOne: true
      referencedRelation: "payment"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payment_stage_id_project_id_fkey"
      columns: ["stage_id","project_id"]
isOneToOne: false
      referencedRelation: "stage"
      referencedColumns: ["id","project_id"]
    }
                  ]
                },"profile": {
                  Row: {
                    "city": string | null,"country": string | null,"created_at": string,"id": string,"name": string | null,"phone": string | null,"avatar_colour": string
                  }
                  ComputedFields: never
                  Insert: {
                    "city"?: string | null,"country"?: string | null,"created_at"?: string,"id": string,"name"?: string | null,"phone"?: string | null,"avatar_colour"?: string
                  }
                  Update: {
                    "city"?: string | null,"country"?: string | null,"created_at"?: string,"id"?: string,"name"?: string | null,"phone"?: string | null,"avatar_colour"?: string
                  }
                  Relationships: [
                    
                  ]
                },"profile_private": {
                  Row: {
                    "date_of_birth": string | null,"email": string | null,"id": string,"occupation": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "date_of_birth"?: string | null,"email"?: string | null,"id"?: string,"occupation"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "date_of_birth"?: string | null,"email"?: string | null,"id"?: string,"occupation"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profile_private_id_fkey"
      columns: ["id"]
isOneToOne: true
      referencedRelation: "profile"
      referencedColumns: ["id"]
    }
                  ]
                },"project": {
                  Row: {
                    "address": string | null,"address_lat": number | null,"address_lng": number | null,"budget_agreed_at": string | null,"budget_approved_at": string | null,"budget_contractor_agreed_at": string | null,"budget_owner_agreed_at": string | null,"created_at": string,"created_by": string,"drawings_approved_at": string | null,"id": string,"name": string,"owner_organization_id": string,"site_lat": number | null,"site_lng": number | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"address_lat"?: number | null,"address_lng"?: number | null,"budget_agreed_at"?: string | null,"budget_approved_at"?: string | null,"budget_contractor_agreed_at"?: string | null,"budget_owner_agreed_at"?: string | null,"created_at"?: string,"created_by"?: string,"drawings_approved_at"?: string | null,"id"?: string,"name": string,"owner_organization_id"?: string,"site_lat"?: number | null,"site_lng"?: number | null,"status"?: string
                  }
                  Update: {
                    "address"?: string | null,"address_lat"?: number | null,"address_lng"?: number | null,"budget_agreed_at"?: string | null,"budget_approved_at"?: string | null,"budget_contractor_agreed_at"?: string | null,"budget_owner_agreed_at"?: string | null,"created_at"?: string,"created_by"?: string,"drawings_approved_at"?: string | null,"id"?: string,"name"?: string,"owner_organization_id"?: string,"site_lat"?: number | null,"site_lng"?: number | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "project_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "project_owner_organization_id_fkey"
      columns: ["owner_organization_id"]
isOneToOne: false
      referencedRelation: "organization"
      referencedColumns: ["id"]
    }
                  ]
                },"project_organization": {
                  Row: {
                    "capacities": (string)[],"created_at": string,"ended_at": string | null,"id": string,"invited_by": string | null,"organization_id": string,"project_id": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "capacities": (string)[],"created_at"?: string,"ended_at"?: string | null,"id"?: string,"invited_by"?: string | null,"organization_id": string,"project_id": string,"status": string
                  }
                  Update: {
                    "capacities"?: (string)[],"created_at"?: string,"ended_at"?: string | null,"id"?: string,"invited_by"?: string | null,"organization_id"?: string,"project_id"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "project_organization_invited_by_fkey"
      columns: ["invited_by"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "project_organization_organization_id_fkey"
      columns: ["organization_id"]
isOneToOne: false
      referencedRelation: "organization"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "project_organization_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "project"
      referencedColumns: ["id"]
    }
                  ]
                },"stage": {
                  Row: {
                    "created_at": string,"id": string,"name": string,"planned_end": string | null,"planned_start": string | null,"position": number,"project_id": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"name": string,"planned_end"?: string | null,"planned_start"?: string | null,"position": number,"project_id": string,"status"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string,"planned_end"?: string | null,"planned_start"?: string | null,"position"?: number,"project_id"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "stage_project_id_fkey"
      columns: ["project_id"]
isOneToOne: false
      referencedRelation: "project"
      referencedColumns: ["id"]
    }
                  ]
                },"stage_budget": {
                  Row: {
                    "agreed_at": string | null,"amount_kobo": number,"offer_by": string | null,"offer_kobo": number | null,"project_id": string,"question_by": string | null,"stage_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "agreed_at"?: string | null,"amount_kobo": number,"offer_by"?: string | null,"offer_kobo"?: number | null,"project_id": string,"question_by"?: string | null,"stage_id": string
                  }
                  Update: {
                    "agreed_at"?: string | null,"amount_kobo"?: number,"offer_by"?: string | null,"offer_kobo"?: number | null,"project_id"?: string,"question_by"?: string | null,"stage_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "stage_budget_offer_by_fkey"
      columns: ["offer_by"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "stage_budget_question_by_fkey"
      columns: ["question_by"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "stage_budget_stage_id_project_id_fkey"
      columns: ["stage_id","project_id"]
isOneToOne: false
      referencedRelation: "stage"
      referencedColumns: ["id","project_id"]
    }
                  ]
                },"submission": {
                  Row: {
                    "created_at": string,"evidence_ids": (string)[],"id": string,"note": string | null,"project_id": string,"stage_id": string,"submitted_by": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"evidence_ids": (string)[],"id"?: string,"note"?: string | null,"project_id": string,"stage_id": string,"submitted_by"?: string
                  }
                  Update: {
                    "created_at"?: string,"evidence_ids"?: (string)[],"id"?: string,"note"?: string | null,"project_id"?: string,"stage_id"?: string,"submitted_by"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "submission_stage_id_project_id_fkey"
      columns: ["stage_id","project_id"]
isOneToOne: false
      referencedRelation: "stage"
      referencedColumns: ["id","project_id"]
    },{
      foreignKeyName: "submission_submitted_by_fkey"
      columns: ["submitted_by"]
isOneToOne: false
      referencedRelation: "profile"
      referencedColumns: ["id"]
    }
                  ]
                },"updates_read": {
                  Row: {
                    "read_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "read_at": string,"user_id": string
                  }
                  Update: {
                    "read_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "updates_read_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profile"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "agree_budget":
{ Args: { "p_project": string }; Returns: undefined
                           },
"agree_budget_stage":
{ Args: { "p_stage": string }; Returns: undefined
                           },
"approve_budget":
{ Args: { "p_amounts": (number)[],"p_project": string }; Returns: undefined
                           },
"approve_drawings":
{ Args: { "p_project": string }; Returns: undefined
                           },
"ask_about_budget":
{ Args: { "p_stage": string,"p_text": string }; Returns: undefined
                           },
"ask_document":
{ Args: { "p_project": string,"p_type": string }; Returns: undefined
                           },
"budget_line_for":
{ Args: { "p_stage": string }; Returns: {
              "agreed_at": string | null,
"amount_kobo": number,
"offer_by": string | null,
"offer_kobo": number | null,
"project_id": string,
"question_by": string | null,
"stage_id": string
            }
                          SetofOptions: {
        from: "*"
        to: "stage_budget"
        isOneToOne: true
        isSetofReturn: false
      } },
"can_remove_evidence":
{ Args: { "p_evidence": string }; Returns: boolean
                           },
"can_see_document":
{ Args: { "p_project": string,"p_type": string }; Returns: boolean
                           },
"can_see_documents":
{ Args: { "p_project": string }; Returns: boolean
                           },
"can_see_money":
{ Args: { "p_project": string }; Returns: boolean
                           },
"can_see_organization":
{ Args: { "p_org": string }; Returns: boolean
                           },
"distance_m":
{ Args: { "lat1": number,"lat2": number,"lng1": number,"lng2": number }; Returns: number
                           },
"document_section":
{ Args: { "p_type": string }; Returns: string
                           },
"document_types":
{ Args: { "p_project": string }; Returns: {
              "can_see": boolean,"type": string
            }[]
                           },
"is_member":
{ Args: { "p_project": string }; Returns: boolean
                           },
"log_document_view":
{ Args: { "p_document": string }; Returns: undefined
                           },
"mark_updates_read":
{ Args: { "p_at": string }; Returns: undefined
                           },
"my_money_projects":
{ Args: Record<PropertyKey, never>; Returns: string[]
                           },
"my_projects":
{ Args: Record<PropertyKey, never>; Returns: string[]
                           },
"my_workspace":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"org_role":
{ Args: { "p_org": string }; Returns: string
                           },
"owner_setup_done":
{ Args: { "p_project": string }; Returns: boolean
                           },
"path_project":
{ Args: { "p_name": string }; Returns: string
                           },
"pin_site":
{ Args: { "p_lat": number,"p_lng": number,"p_project": string }; Returns: undefined
                           },
"remove_evidence":
{ Args: { "p_evidence": string }; Returns: undefined
                           },
"review_document":
{ Args: { "p_decision": string,"p_document": string,"p_note": string }; Returns: undefined
                           },
"role_in":
{ Args: { "p_project": string }; Returns: string
                           },
"share_document":
{ Args: { "p_allowed": boolean,"p_project": string,"p_type": string,"p_user": string }; Returns: undefined
                           },
"start_stage":
{ Args: { "p_stage": string }; Returns: undefined
                           },
"suggest_budget_amount":
{ Args: { "p_amount": number,"p_reason": string,"p_stage": string }; Returns: undefined
                           },
"unread_updates":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"updates_feed":
{ Args: Record<PropertyKey, never>; Returns: Database["public"]["Tables"]["activity_event"]["Row"][]
                          SetofOptions: {
        from: "*"
        to: "activity_event"
        isOneToOne: false
        isSetofReturn: true
      } }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
