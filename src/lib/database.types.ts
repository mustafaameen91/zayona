
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "advances": {
                  Row: {
                    "amount": number,"amount_iqd": number | null,"created_at": string,"currency": Database["public"]['Enums']["currency"],"employee_id": string,"fx_rate": number,"given_on": string,"id": string,"notes": string | null,"number": number
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"amount_iqd"?: never,"created_at"?: string,"currency"?: Database["public"]['Enums']["currency"],"employee_id": string,"fx_rate"?: number,"given_on"?: string,"id"?: string,"notes"?: string | null,"number"?: never
                  }
                  Update: {
                    "amount"?: number,"amount_iqd"?: never,"created_at"?: string,"currency"?: Database["public"]['Enums']["currency"],"employee_id"?: string,"fx_rate"?: number,"given_on"?: string,"id"?: string,"notes"?: string | null,"number"?: never
                  }
                  Relationships: [
                    {
      foreignKeyName: "advances_employee_id_fkey"
      columns: ["employee_id"]
isOneToOne: false
      referencedRelation: "advance_balances"
      referencedColumns: ["employee_id"]
    },{
      foreignKeyName: "advances_employee_id_fkey"
      columns: ["employee_id"]
isOneToOne: false
      referencedRelation: "employees"
      referencedColumns: ["id"]
    }
                  ]
                },"app_admins": {
                  Row: {
                    "created_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"audit_log": {
                  Row: {
                    "action": string,"actor": string | null,"at": string,"id": number,"new_data": Json | null,"old_data": Json | null,"row_id": string | null,"table_name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor"?: string | null,"at"?: string,"id"?: never,"new_data"?: Json | null,"old_data"?: Json | null,"row_id"?: string | null,"table_name": string
                  }
                  Update: {
                    "action"?: string,"actor"?: string | null,"at"?: string,"id"?: never,"new_data"?: Json | null,"old_data"?: Json | null,"row_id"?: string | null,"table_name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"box_transfers": {
                  Row: {
                    "amount_from": number,"amount_to": number,"created_at": string,"entry_date": string,"from_currency": Database["public"]['Enums']["currency"],"fx_rate": number,"id": string,"notes": string | null,"number": number,"to_currency": Database["public"]['Enums']["currency"]
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_from": number,"amount_to": number,"created_at"?: string,"entry_date"?: string,"from_currency": Database["public"]['Enums']["currency"],"fx_rate": number,"id"?: string,"notes"?: string | null,"number"?: never,"to_currency": Database["public"]['Enums']["currency"]
                  }
                  Update: {
                    "amount_from"?: number,"amount_to"?: number,"created_at"?: string,"entry_date"?: string,"from_currency"?: Database["public"]['Enums']["currency"],"fx_rate"?: number,"id"?: string,"notes"?: string | null,"number"?: never,"to_currency"?: Database["public"]['Enums']["currency"]
                  }
                  Relationships: [
                    
                  ]
                },"customer_documents": {
                  Row: {
                    "created_at": string,"customer_id": string,"id": string,"label": string | null,"path": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"customer_id": string,"id"?: string,"label"?: string | null,"path": string
                  }
                  Update: {
                    "created_at"?: string,"customer_id"?: string,"id"?: string,"label"?: string | null,"path"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "customer_documents_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "collection_list"
      referencedColumns: ["customer_id"]
    },{
      foreignKeyName: "customer_documents_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    }
                  ]
                },"customers": {
                  Row: {
                    "address": string | null,"created_at": string,"disabled": boolean,"id": string,"name": string,"notes": string | null,"notifications_muted": boolean,"phone": string | null,"phone2": string | null,"rep_id": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"created_at"?: string,"disabled"?: boolean,"id"?: string,"name": string,"notes"?: string | null,"notifications_muted"?: boolean,"phone"?: string | null,"phone2"?: string | null,"rep_id"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "address"?: string | null,"created_at"?: string,"disabled"?: boolean,"id"?: string,"name"?: string,"notes"?: string | null,"notifications_muted"?: boolean,"phone"?: string | null,"phone2"?: string | null,"rep_id"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "customers_rep_id_fkey"
      columns: ["rep_id"]
isOneToOne: false
      referencedRelation: "advance_balances"
      referencedColumns: ["employee_id"]
    },{
      foreignKeyName: "customers_rep_id_fkey"
      columns: ["rep_id"]
isOneToOne: false
      referencedRelation: "employees"
      referencedColumns: ["id"]
    }
                  ]
                },"employee_salary_history": {
                  Row: {
                    "changed_at": string,"currency": Database["public"]['Enums']["currency"],"employee_id": string,"id": string,"new_salary": number,"previous_salary": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "changed_at"?: string,"currency": Database["public"]['Enums']["currency"],"employee_id": string,"id"?: string,"new_salary": number,"previous_salary"?: number | null
                  }
                  Update: {
                    "changed_at"?: string,"currency"?: Database["public"]['Enums']["currency"],"employee_id"?: string,"id"?: string,"new_salary"?: number,"previous_salary"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "employee_salary_history_employee_id_fkey"
      columns: ["employee_id"]
isOneToOne: false
      referencedRelation: "advance_balances"
      referencedColumns: ["employee_id"]
    },{
      foreignKeyName: "employee_salary_history_employee_id_fkey"
      columns: ["employee_id"]
isOneToOne: false
      referencedRelation: "employees"
      referencedColumns: ["id"]
    }
                  ]
                },"employees": {
                  Row: {
                    "active": boolean,"base_salary": number,"created_at": string,"id": string,"is_rep": boolean,"job_title": string | null,"name": string,"phone": string | null,"salary_currency": Database["public"]['Enums']["currency"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"base_salary"?: number,"created_at"?: string,"id"?: string,"is_rep"?: boolean,"job_title"?: string | null,"name": string,"phone"?: string | null,"salary_currency"?: Database["public"]['Enums']["currency"],"updated_at"?: string
                  }
                  Update: {
                    "active"?: boolean,"base_salary"?: number,"created_at"?: string,"id"?: string,"is_rep"?: boolean,"job_title"?: string | null,"name"?: string,"phone"?: string | null,"salary_currency"?: Database["public"]['Enums']["currency"],"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"expense_types": {
                  Row: {
                    "active": boolean,"id": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"id"?: string,"name": string
                  }
                  Update: {
                    "active"?: boolean,"id"?: string,"name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"expenses": {
                  Row: {
                    "amount": number,"amount_iqd": number | null,"created_at": string,"currency": Database["public"]['Enums']["currency"],"fx_rate": number,"id": string,"notes": string | null,"number": number,"paid_by": string | null,"payroll_run_id": string | null,"receipt_path": string | null,"received_by": string | null,"spent_on": string,"type_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"amount_iqd"?: never,"created_at"?: string,"currency"?: Database["public"]['Enums']["currency"],"fx_rate"?: number,"id"?: string,"notes"?: string | null,"number"?: never,"paid_by"?: string | null,"payroll_run_id"?: string | null,"receipt_path"?: string | null,"received_by"?: string | null,"spent_on"?: string,"type_id": string
                  }
                  Update: {
                    "amount"?: number,"amount_iqd"?: never,"created_at"?: string,"currency"?: Database["public"]['Enums']["currency"],"fx_rate"?: number,"id"?: string,"notes"?: string | null,"number"?: never,"paid_by"?: string | null,"payroll_run_id"?: string | null,"receipt_path"?: string | null,"received_by"?: string | null,"spent_on"?: string,"type_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "expenses_payroll_run_id_fkey"
      columns: ["payroll_run_id"]
isOneToOne: false
      referencedRelation: "payroll_runs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "expenses_type_id_fkey"
      columns: ["type_id"]
isOneToOne: false
      referencedRelation: "expense_types"
      referencedColumns: ["id"]
    }
                  ]
                },"installment_plans": {
                  Row: {
                    "active": boolean,"created_at": string,"frequency": Database["public"]['Enums']["frequency"],"id": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"created_at"?: string,"frequency": Database["public"]['Enums']["frequency"],"id"?: string,"name": string
                  }
                  Update: {
                    "active"?: boolean,"created_at"?: string,"frequency"?: Database["public"]['Enums']["frequency"],"id"?: string,"name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"installments": {
                  Row: {
                    "amount": number,"due_date": string,"id": string,"sale_id": string,"seq": number
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"due_date": string,"id"?: string,"sale_id": string,"seq": number
                  }
                  Update: {
                    "amount"?: number,"due_date"?: string,"id"?: string,"sale_id"?: string,"seq"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "installments_sale_id_fkey"
      columns: ["sale_id"]
isOneToOne: false
      referencedRelation: "collection_list"
      referencedColumns: ["sale_id"]
    },{
      foreignKeyName: "installments_sale_id_fkey"
      columns: ["sale_id"]
isOneToOne: false
      referencedRelation: "sale_balances"
      referencedColumns: ["sale_id"]
    },{
      foreignKeyName: "installments_sale_id_fkey"
      columns: ["sale_id"]
isOneToOne: false
      referencedRelation: "sales"
      referencedColumns: ["id"]
    }
                  ]
                },"notification_log": {
                  Row: {
                    "body": string | null,"kind": string,"sent_on": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: string | null,"kind": string,"sent_on"?: string
                  }
                  Update: {
                    "body"?: string | null,"kind"?: string,"sent_on"?: string
                  }
                  Relationships: [
                    
                  ]
                },"opening_balances": {
                  Row: {
                    "amount": number,"box": Database["public"]['Enums']["currency"],"created_at": string,"entry_date": string,"notes": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"box": Database["public"]['Enums']["currency"],"created_at"?: string,"entry_date"?: string,"notes"?: string | null
                  }
                  Update: {
                    "amount"?: number,"box"?: Database["public"]['Enums']["currency"],"created_at"?: string,"entry_date"?: string,"notes"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"partner_injections": {
                  Row: {
                    "amount": number,"amount_iqd": number | null,"created_at": string,"currency": Database["public"]['Enums']["currency"],"entry_date": string,"fx_rate": number,"id": string,"notes": string | null,"number": number,"partner_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"amount_iqd"?: never,"created_at"?: string,"currency"?: Database["public"]['Enums']["currency"],"entry_date"?: string,"fx_rate"?: number,"id"?: string,"notes"?: string | null,"number"?: never,"partner_id": string
                  }
                  Update: {
                    "amount"?: number,"amount_iqd"?: never,"created_at"?: string,"currency"?: Database["public"]['Enums']["currency"],"entry_date"?: string,"fx_rate"?: number,"id"?: string,"notes"?: string | null,"number"?: never,"partner_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "partner_injections_partner_id_fkey"
      columns: ["partner_id"]
isOneToOne: false
      referencedRelation: "partner_balances"
      referencedColumns: ["partner_id"]
    },{
      foreignKeyName: "partner_injections_partner_id_fkey"
      columns: ["partner_id"]
isOneToOne: false
      referencedRelation: "partners"
      referencedColumns: ["id"]
    }
                  ]
                },"partner_repayments": {
                  Row: {
                    "amount": number,"amount_iqd": number | null,"created_at": string,"currency": Database["public"]['Enums']["currency"],"entry_date": string,"fx_rate": number,"id": string,"notes": string | null,"number": number,"partner_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"amount_iqd"?: never,"created_at"?: string,"currency"?: Database["public"]['Enums']["currency"],"entry_date"?: string,"fx_rate"?: number,"id"?: string,"notes"?: string | null,"number"?: never,"partner_id": string
                  }
                  Update: {
                    "amount"?: number,"amount_iqd"?: never,"created_at"?: string,"currency"?: Database["public"]['Enums']["currency"],"entry_date"?: string,"fx_rate"?: number,"id"?: string,"notes"?: string | null,"number"?: never,"partner_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "partner_repayments_partner_id_fkey"
      columns: ["partner_id"]
isOneToOne: false
      referencedRelation: "partner_balances"
      referencedColumns: ["partner_id"]
    },{
      foreignKeyName: "partner_repayments_partner_id_fkey"
      columns: ["partner_id"]
isOneToOne: false
      referencedRelation: "partners"
      referencedColumns: ["id"]
    }
                  ]
                },"partners": {
                  Row: {
                    "created_at": string,"id": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"name": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string
                  }
                  Relationships: [
                    
                  ]
                },"payments": {
                  Row: {
                    "amount": number,"amount_iqd": number | null,"created_at": string,"currency": Database["public"]['Enums']["currency"],"customer_id": string | null,"fx_rate": number,"id": string,"kind": Database["public"]['Enums']["payment_kind"],"notes": string | null,"number": number,"paid_on": string,"received_by": string | null,"sale_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"amount_iqd"?: never,"created_at"?: string,"currency"?: Database["public"]['Enums']["currency"],"customer_id"?: string | null,"fx_rate"?: number,"id"?: string,"kind": Database["public"]['Enums']["payment_kind"],"notes"?: string | null,"number"?: never,"paid_on"?: string,"received_by"?: string | null,"sale_id": string
                  }
                  Update: {
                    "amount"?: number,"amount_iqd"?: never,"created_at"?: string,"currency"?: Database["public"]['Enums']["currency"],"customer_id"?: string | null,"fx_rate"?: number,"id"?: string,"kind"?: Database["public"]['Enums']["payment_kind"],"notes"?: string | null,"number"?: never,"paid_on"?: string,"received_by"?: string | null,"sale_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "payments_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "collection_list"
      referencedColumns: ["customer_id"]
    },{
      foreignKeyName: "payments_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_received_by_fkey"
      columns: ["received_by"]
isOneToOne: false
      referencedRelation: "advance_balances"
      referencedColumns: ["employee_id"]
    },{
      foreignKeyName: "payments_received_by_fkey"
      columns: ["received_by"]
isOneToOne: false
      referencedRelation: "employees"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payments_sale_id_fkey"
      columns: ["sale_id"]
isOneToOne: false
      referencedRelation: "collection_list"
      referencedColumns: ["sale_id"]
    },{
      foreignKeyName: "payments_sale_id_fkey"
      columns: ["sale_id"]
isOneToOne: false
      referencedRelation: "sale_balances"
      referencedColumns: ["sale_id"]
    },{
      foreignKeyName: "payments_sale_id_fkey"
      columns: ["sale_id"]
isOneToOne: false
      referencedRelation: "sales"
      referencedColumns: ["id"]
    }
                  ]
                },"payroll_items": {
                  Row: {
                    "absence_deduction": number | null,"absent_days": number,"advance_deduction": number,"base_salary": number,"bonus": number,"currency": Database["public"]['Enums']["currency"],"employee_id": string,"employee_name": string,"id": string,"incentive_amount": number,"incentive_type": Database["public"]['Enums']["adjust_type"] | null,"incentive_value": number | null,"job_title": string | null,"net": number | null,"notes": string | null,"other_additions": number,"other_deductions": number,"penalty": number,"run_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "absence_deduction"?: never,"absent_days"?: number,"advance_deduction"?: number,"base_salary": number,"bonus"?: number,"currency": Database["public"]['Enums']["currency"],"employee_id": string,"employee_name": string,"id"?: string,"incentive_amount"?: number,"incentive_type"?: Database["public"]['Enums']["adjust_type"] | null,"incentive_value"?: number | null,"job_title"?: string | null,"net"?: never,"notes"?: string | null,"other_additions"?: number,"other_deductions"?: number,"penalty"?: number,"run_id": string
                  }
                  Update: {
                    "absence_deduction"?: never,"absent_days"?: number,"advance_deduction"?: number,"base_salary"?: number,"bonus"?: number,"currency"?: Database["public"]['Enums']["currency"],"employee_id"?: string,"employee_name"?: string,"id"?: string,"incentive_amount"?: number,"incentive_type"?: Database["public"]['Enums']["adjust_type"] | null,"incentive_value"?: number | null,"job_title"?: string | null,"net"?: never,"notes"?: string | null,"other_additions"?: number,"other_deductions"?: number,"penalty"?: number,"run_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "payroll_items_employee_id_fkey"
      columns: ["employee_id"]
isOneToOne: false
      referencedRelation: "advance_balances"
      referencedColumns: ["employee_id"]
    },{
      foreignKeyName: "payroll_items_employee_id_fkey"
      columns: ["employee_id"]
isOneToOne: false
      referencedRelation: "employees"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "payroll_items_run_id_fkey"
      columns: ["run_id"]
isOneToOne: false
      referencedRelation: "payroll_runs"
      referencedColumns: ["id"]
    }
                  ]
                },"payroll_runs": {
                  Row: {
                    "approved_at": string | null,"created_at": string,"id": string,"notes": string | null,"paid_at": string | null,"pay_date": string | null,"period": string,"status": Database["public"]['Enums']["payroll_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "approved_at"?: string | null,"created_at"?: string,"id"?: string,"notes"?: string | null,"paid_at"?: string | null,"pay_date"?: string | null,"period": string,"status"?: Database["public"]['Enums']["payroll_status"]
                  }
                  Update: {
                    "approved_at"?: string | null,"created_at"?: string,"id"?: string,"notes"?: string | null,"paid_at"?: string | null,"pay_date"?: string | null,"period"?: string,"status"?: Database["public"]['Enums']["payroll_status"]
                  }
                  Relationships: [
                    
                  ]
                },"plan_terms": {
                  Row: {
                    "active": boolean,"id": string,"months": number,"plan_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"id"?: string,"months": number,"plan_id": string
                  }
                  Update: {
                    "active"?: boolean,"id"?: string,"months"?: number,"plan_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "plan_terms_plan_id_fkey"
      columns: ["plan_id"]
isOneToOne: false
      referencedRelation: "installment_plans"
      referencedColumns: ["id"]
    }
                  ]
                },"product_markups": {
                  Row: {
                    "markup_type": Database["public"]['Enums']["adjust_type"],"markup_value": number,"product_id": string,"term_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "markup_type": Database["public"]['Enums']["adjust_type"],"markup_value": number,"product_id": string,"term_id": string
                  }
                  Update: {
                    "markup_type"?: Database["public"]['Enums']["adjust_type"],"markup_value"?: number,"product_id"?: string,"term_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "product_markups_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "product_stock"
      referencedColumns: ["product_id"]
    },{
      foreignKeyName: "product_markups_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "product_markups_term_id_fkey"
      columns: ["term_id"]
isOneToOne: false
      referencedRelation: "plan_terms"
      referencedColumns: ["id"]
    }
                  ]
                },"products": {
                  Row: {
                    "active": boolean,"brand": string | null,"cash_price": number,"category": Database["public"]['Enums']["product_category"],"created_at": string,"id": string,"image_path": string | null,"low_stock_threshold": number,"model": string | null,"name": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"brand"?: string | null,"cash_price": number,"category": Database["public"]['Enums']["product_category"],"created_at"?: string,"id"?: string,"image_path"?: string | null,"low_stock_threshold"?: number,"model"?: string | null,"name": string,"updated_at"?: string
                  }
                  Update: {
                    "active"?: boolean,"brand"?: string | null,"cash_price"?: number,"category"?: Database["public"]['Enums']["product_category"],"created_at"?: string,"id"?: string,"image_path"?: string | null,"low_stock_threshold"?: number,"model"?: string | null,"name"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"purchase_order_items": {
                  Row: {
                    "id": string,"product_id": string,"purchase_order_id": string,"qty": number,"serials": (string)[],"unit_cost": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"product_id": string,"purchase_order_id": string,"qty": number,"serials"?: (string)[],"unit_cost": number
                  }
                  Update: {
                    "id"?: string,"product_id"?: string,"purchase_order_id"?: string,"qty"?: number,"serials"?: (string)[],"unit_cost"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "purchase_order_items_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "product_stock"
      referencedColumns: ["product_id"]
    },{
      foreignKeyName: "purchase_order_items_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "purchase_order_items_purchase_order_id_fkey"
      columns: ["purchase_order_id"]
isOneToOne: false
      referencedRelation: "purchase_order_totals"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "purchase_order_items_purchase_order_id_fkey"
      columns: ["purchase_order_id"]
isOneToOne: false
      referencedRelation: "purchase_orders"
      referencedColumns: ["id"]
    }
                  ]
                },"purchase_orders": {
                  Row: {
                    "created_at": string,"currency": Database["public"]['Enums']["currency"],"fx_rate": number,"id": string,"notes": string | null,"number": number,"order_date": string,"payment": Database["public"]['Enums']["po_payment"],"received_at": string | null,"status": Database["public"]['Enums']["po_status"],"supplier_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"currency"?: Database["public"]['Enums']["currency"],"fx_rate"?: number,"id"?: string,"notes"?: string | null,"number"?: never,"order_date"?: string,"payment": Database["public"]['Enums']["po_payment"],"received_at"?: string | null,"status"?: Database["public"]['Enums']["po_status"],"supplier_id": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"currency"?: Database["public"]['Enums']["currency"],"fx_rate"?: number,"id"?: string,"notes"?: string | null,"number"?: never,"order_date"?: string,"payment"?: Database["public"]['Enums']["po_payment"],"received_at"?: string | null,"status"?: Database["public"]['Enums']["po_status"],"supplier_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "purchase_orders_supplier_id_fkey"
      columns: ["supplier_id"]
isOneToOne: false
      referencedRelation: "supplier_balances"
      referencedColumns: ["supplier_id"]
    },{
      foreignKeyName: "purchase_orders_supplier_id_fkey"
      columns: ["supplier_id"]
isOneToOne: false
      referencedRelation: "suppliers"
      referencedColumns: ["id"]
    }
                  ]
                },"push_subscriptions": {
                  Row: {
                    "auth": string,"created_at": string,"endpoint": string,"p256dh": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "auth": string,"created_at"?: string,"endpoint": string,"p256dh": string,"user_id"?: string
                  }
                  Update: {
                    "auth"?: string,"created_at"?: string,"endpoint"?: string,"p256dh"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"sale_items": {
                  Row: {
                    "cost_iqd": number,"id": string,"line_total": number,"markup_type": Database["public"]['Enums']["adjust_type"] | null,"markup_value": number | null,"product_id": string,"qty": number,"sale_id": string,"stock_unit_id": string | null,"unit_cash_price": number,"unit_price": number
                  }
                  ComputedFields: never
                  Insert: {
                    "cost_iqd": number,"id"?: string,"line_total": number,"markup_type"?: Database["public"]['Enums']["adjust_type"] | null,"markup_value"?: number | null,"product_id": string,"qty": number,"sale_id": string,"stock_unit_id"?: string | null,"unit_cash_price": number,"unit_price": number
                  }
                  Update: {
                    "cost_iqd"?: number,"id"?: string,"line_total"?: number,"markup_type"?: Database["public"]['Enums']["adjust_type"] | null,"markup_value"?: number | null,"product_id"?: string,"qty"?: number,"sale_id"?: string,"stock_unit_id"?: string | null,"unit_cash_price"?: number,"unit_price"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "sale_items_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "product_stock"
      referencedColumns: ["product_id"]
    },{
      foreignKeyName: "sale_items_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sale_items_sale_id_fkey"
      columns: ["sale_id"]
isOneToOne: false
      referencedRelation: "collection_list"
      referencedColumns: ["sale_id"]
    },{
      foreignKeyName: "sale_items_sale_id_fkey"
      columns: ["sale_id"]
isOneToOne: false
      referencedRelation: "sale_balances"
      referencedColumns: ["sale_id"]
    },{
      foreignKeyName: "sale_items_sale_id_fkey"
      columns: ["sale_id"]
isOneToOne: false
      referencedRelation: "sales"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sale_items_stock_unit_id_fkey"
      columns: ["stock_unit_id"]
isOneToOne: false
      referencedRelation: "stock_units"
      referencedColumns: ["id"]
    }
                  ]
                },"sales": {
                  Row: {
                    "cost_iqd": number,"created_at": string,"currency": Database["public"]['Enums']["currency"],"customer_id": string | null,"discount_amount": number,"discount_type": Database["public"]['Enums']["adjust_type"] | null,"discount_value": number | null,"down_payment": number,"frequency": Database["public"]['Enums']["frequency"] | null,"fx_rate": number,"id": string,"installment_count": number | null,"kind": Database["public"]['Enums']["sale_kind"],"months": number | null,"notes": string | null,"number": number,"plan_name": string | null,"rep_id": string | null,"sale_date": string,"status": Database["public"]['Enums']["sale_status"],"subtotal": number,"term_id": string | null,"total": number,"total_iqd": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "cost_iqd"?: number,"created_at"?: string,"currency"?: Database["public"]['Enums']["currency"],"customer_id"?: string | null,"discount_amount"?: number,"discount_type"?: Database["public"]['Enums']["adjust_type"] | null,"discount_value"?: number | null,"down_payment"?: number,"frequency"?: Database["public"]['Enums']["frequency"] | null,"fx_rate"?: number,"id"?: string,"installment_count"?: number | null,"kind": Database["public"]['Enums']["sale_kind"],"months"?: number | null,"notes"?: string | null,"number"?: never,"plan_name"?: string | null,"rep_id"?: string | null,"sale_date"?: string,"status"?: Database["public"]['Enums']["sale_status"],"subtotal": number,"term_id"?: string | null,"total": number,"total_iqd"?: never
                  }
                  Update: {
                    "cost_iqd"?: number,"created_at"?: string,"currency"?: Database["public"]['Enums']["currency"],"customer_id"?: string | null,"discount_amount"?: number,"discount_type"?: Database["public"]['Enums']["adjust_type"] | null,"discount_value"?: number | null,"down_payment"?: number,"frequency"?: Database["public"]['Enums']["frequency"] | null,"fx_rate"?: number,"id"?: string,"installment_count"?: number | null,"kind"?: Database["public"]['Enums']["sale_kind"],"months"?: number | null,"notes"?: string | null,"number"?: never,"plan_name"?: string | null,"rep_id"?: string | null,"sale_date"?: string,"status"?: Database["public"]['Enums']["sale_status"],"subtotal"?: number,"term_id"?: string | null,"total"?: number,"total_iqd"?: never
                  }
                  Relationships: [
                    {
      foreignKeyName: "sales_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "collection_list"
      referencedColumns: ["customer_id"]
    },{
      foreignKeyName: "sales_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sales_rep_id_fkey"
      columns: ["rep_id"]
isOneToOne: false
      referencedRelation: "advance_balances"
      referencedColumns: ["employee_id"]
    },{
      foreignKeyName: "sales_rep_id_fkey"
      columns: ["rep_id"]
isOneToOne: false
      referencedRelation: "employees"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sales_term_id_fkey"
      columns: ["term_id"]
isOneToOne: false
      referencedRelation: "plan_terms"
      referencedColumns: ["id"]
    }
                  ]
                },"settings": {
                  Row: {
                    "default_usd_rate": number,"id": boolean,"liquidity_alert_enabled": boolean,"overdue_alert_days": number,"rounding_unit": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "default_usd_rate"?: number,"id"?: boolean,"liquidity_alert_enabled"?: boolean,"overdue_alert_days"?: number,"rounding_unit"?: number,"updated_at"?: string
                  }
                  Update: {
                    "default_usd_rate"?: number,"id"?: boolean,"liquidity_alert_enabled"?: boolean,"overdue_alert_days"?: number,"rounding_unit"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"stock_batches": {
                  Row: {
                    "id": string,"product_id": string,"purchase_order_item_id": string | null,"qty_received": number,"qty_remaining": number,"received_at": string,"unit_cost_iqd": number
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"product_id": string,"purchase_order_item_id"?: string | null,"qty_received": number,"qty_remaining": number,"received_at"?: string,"unit_cost_iqd": number
                  }
                  Update: {
                    "id"?: string,"product_id"?: string,"purchase_order_item_id"?: string | null,"qty_received"?: number,"qty_remaining"?: number,"received_at"?: string,"unit_cost_iqd"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "stock_batches_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "product_stock"
      referencedColumns: ["product_id"]
    },{
      foreignKeyName: "stock_batches_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "stock_batches_purchase_order_item_id_fkey"
      columns: ["purchase_order_item_id"]
isOneToOne: false
      referencedRelation: "purchase_order_items"
      referencedColumns: ["id"]
    }
                  ]
                },"stock_units": {
                  Row: {
                    "batch_id": string,"id": string,"product_id": string,"serial": string,"sold": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "batch_id": string,"id"?: string,"product_id": string,"serial": string,"sold"?: boolean
                  }
                  Update: {
                    "batch_id"?: string,"id"?: string,"product_id"?: string,"serial"?: string,"sold"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "stock_units_batch_id_fkey"
      columns: ["batch_id"]
isOneToOne: false
      referencedRelation: "stock_batches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "stock_units_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "product_stock"
      referencedColumns: ["product_id"]
    },{
      foreignKeyName: "stock_units_product_id_fkey"
      columns: ["product_id"]
isOneToOne: false
      referencedRelation: "products"
      referencedColumns: ["id"]
    }
                  ]
                },"supplier_payments": {
                  Row: {
                    "amount": number,"amount_iqd": number | null,"created_at": string,"currency": Database["public"]['Enums']["currency"],"fx_rate": number,"id": string,"notes": string | null,"paid_on": string,"purchase_order_id": string | null,"supplier_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"amount_iqd"?: never,"created_at"?: string,"currency"?: Database["public"]['Enums']["currency"],"fx_rate"?: number,"id"?: string,"notes"?: string | null,"paid_on"?: string,"purchase_order_id"?: string | null,"supplier_id": string
                  }
                  Update: {
                    "amount"?: number,"amount_iqd"?: never,"created_at"?: string,"currency"?: Database["public"]['Enums']["currency"],"fx_rate"?: number,"id"?: string,"notes"?: string | null,"paid_on"?: string,"purchase_order_id"?: string | null,"supplier_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "supplier_payments_purchase_order_id_fkey"
      columns: ["purchase_order_id"]
isOneToOne: false
      referencedRelation: "purchase_order_totals"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "supplier_payments_purchase_order_id_fkey"
      columns: ["purchase_order_id"]
isOneToOne: false
      referencedRelation: "purchase_orders"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "supplier_payments_supplier_id_fkey"
      columns: ["supplier_id"]
isOneToOne: false
      referencedRelation: "supplier_balances"
      referencedColumns: ["supplier_id"]
    },{
      foreignKeyName: "supplier_payments_supplier_id_fkey"
      columns: ["supplier_id"]
isOneToOne: false
      referencedRelation: "suppliers"
      referencedColumns: ["id"]
    }
                  ]
                },"suppliers": {
                  Row: {
                    "active": boolean,"address": string | null,"created_at": string,"id": string,"name": string,"notes": string | null,"phone": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"address"?: string | null,"created_at"?: string,"id"?: string,"name": string,"notes"?: string | null,"phone"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "active"?: boolean,"address"?: string | null,"created_at"?: string,"id"?: string,"name"?: string,"notes"?: string | null,"phone"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            "advance_balances": {
                  Row: {
                    "currency": Database["public"]['Enums']["currency"],"deducted": number | null,"employee_id": string,"given": number | null,"outstanding": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"box_balances": {
                  Row: {
                    "balance": number | null,"box": Database["public"]['Enums']["currency"] | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"cash_ledger": {
                  Row: {
                    "amount_in": number | null,"amount_out": number | null,"box": Database["public"]['Enums']["currency"] | null,"created_at": string | null,"entry_date": string | null,"kind": string | null,"link_id": string | null,"ref_id": string | null,"ref_number": number | null,"source": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"collection_list": {
                  Row: {
                    "customer_id": string,"customer_name": string,"days_late": number | null,"due_today": number | null,"frequency": Database["public"]['Enums']["frequency"] | null,"notifications_muted": boolean,"oldest_overdue": string | null,"overdue_amount": number | null,"overdue_count": number | null,"phone": string | null,"phone2": string | null,"plan_name": string | null,"rep_id": string | null,"sale_id": string,"sale_number": number
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"installment_status": {
                  Row: {
                    "amount": number,"days_late": number | null,"due_date": string,"id": string,"paid_amount": number | null,"sale_id": string,"seq": number,"status": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "installments_sale_id_fkey"
      columns: ["sale_id"]
isOneToOne: false
      referencedRelation: "collection_list"
      referencedColumns: ["sale_id"]
    },{
      foreignKeyName: "installments_sale_id_fkey"
      columns: ["sale_id"]
isOneToOne: false
      referencedRelation: "sale_balances"
      referencedColumns: ["sale_id"]
    },{
      foreignKeyName: "installments_sale_id_fkey"
      columns: ["sale_id"]
isOneToOne: false
      referencedRelation: "sales"
      referencedColumns: ["id"]
    }
                  ]
                },"partner_balances": {
                  Row: {
                    "injected_iqd": number | null,"name": string,"owed_iqd": number | null,"partner_id": string,"repaid_iqd": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"product_stock": {
                  Row: {
                    "product_id": string,"qty": number | null,"value_iqd": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"purchase_order_totals": {
                  Row: {
                    "id": string,"total": number | null,"total_iqd": number | null,"units": number | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"sale_balances": {
                  Row: {
                    "customer_id": string | null,"down_paid": number | null,"down_payment": number,"installments_paid": number | null,"kind": Database["public"]['Enums']["sale_kind"],"next_due_date": string | null,"oldest_overdue": string | null,"overdue_amount": number | null,"overdue_count": number | null,"remaining": number | null,"sale_id": string,"status": Database["public"]['Enums']["sale_status"],"total": number
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "sales_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "collection_list"
      referencedColumns: ["customer_id"]
    },{
      foreignKeyName: "sales_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    }
                  ]
                },"supplier_balances": {
                  Row: {
                    "balance_iqd": number | null,"paid_iqd": number | null,"purchases_iqd": number | null,"supplier_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                },"supplier_ledger": {
                  Row: {
                    "amount": number | null,"credit_iqd": number | null,"currency": Database["public"]['Enums']["currency"] | null,"debit_iqd": number | null,"entry_date": string | null,"fx_rate": number | null,"kind": string | null,"ref_id": string | null,"ref_number": number | null,"supplier_id": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                }
          }
          Functions: {
            "approve_payroll_run":
{ Args: { "p_run": string }; Returns: undefined
                           },
"box_balance_before":
{ Args: { "p_box": Database["public"]['Enums']["currency"],"p_date": string }; Returns: number
                           },
"consume_fifo":
{ Args: { "p_product": string,"p_qty": number }; Returns: number
                           },
"consume_unit":
{ Args: { "p_product": string,"p_unit": string }; Returns: number
                           },
"create_payroll_run":
{ Args: { "p_period": string }; Returns: string
                           },
"create_sale":
{ Args: { "payload": Json }; Returns: string
                           },
"dashboard_stats":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"enable_admin_rls":
{ Args: { "tbl": unknown }; Returns: undefined
                           },
"enable_audit":
{ Args: { "tbl": unknown }; Returns: undefined
                           },
"is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
                           },
"pay_payroll_run":
{ Args: { "p_date": string,"p_run": string }; Returns: undefined
                           },
"receive_purchase_order":
{ Args: { "po_id": string }; Returns: undefined
                           },
"record_payment":
{ Args: { "p_amount": number,"p_currency": Database["public"]['Enums']["currency"],"p_fx_rate": number,"p_kind": Database["public"]['Enums']["payment_kind"],"p_notes": string,"p_paid_on": string,"p_received_by": string,"p_sale": string }; Returns: string
                           },
"reopen_payroll_run":
{ Args: { "p_run": string }; Returns: undefined
                           },
"report_summary":
{ Args: { "p_from": string,"p_to": string }; Returns: Json
                           }
          }
          Enums: {
            "adjust_type": "percent"|"fixed","currency": "IQD"|"USD","frequency": "daily"|"weekly"|"monthly","payment_kind": "down_payment"|"installment"|"payoff"|"cash_sale","payroll_status": "draft"|"approved"|"paid","po_payment": "cash"|"credit","po_status": "draft"|"received"|"cancelled","product_category": "electrical"|"electronic"|"accessory","sale_kind": "cash"|"installment","sale_status": "active"|"completed"|"cancelled"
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
  "public": {
          Enums: {
            "adjust_type": ["percent", "fixed"],"currency": ["IQD", "USD"],"frequency": ["daily", "weekly", "monthly"],"payment_kind": ["down_payment", "installment", "payoff", "cash_sale"],"payroll_status": ["draft", "approved", "paid"],"po_payment": ["cash", "credit"],"po_status": ["draft", "received", "cancelled"],"product_category": ["electrical", "electronic", "accessory"],"sale_kind": ["cash", "installment"],"sale_status": ["active", "completed", "cancelled"]
          }
        }
} as const
