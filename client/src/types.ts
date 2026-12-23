export type Role = 'student' | 'admin';
export interface User { role: Role; id: number; name: string }

export interface Room { id: number; room_no: number; seater: number; fees_per_month: number; occupied: number; available: number; created_at?: string }
export interface Course { id: number; code: string; short_name: string; full_name: string; students?: number; created_at?: string }
export interface Meta { courses: Course[]; states: string[]; rooms: Room[]; food_fee_per_month: number }

export interface Booking {
  id: number; room_no: number; seater: number; course: string; course_full: string; food: boolean;
  stay_from: string; stay_to: string; duration_months: number; fees_per_month: number; total_fees: number;
  guardian_name: string; guardian_relation: string; guardian_contact: string; emergency_contact: string;
  corr_address: string; corr_city: string; corr_state: string; corr_pincode: string;
  perm_address: string; perm_city: string; perm_state: string; perm_pincode: string;
  roommates: { first_name: string; last_name: string; reg_no: string }[]; created_at?: string;
}

export interface Leave {
  id: number; leave_from: string; leave_to: string; reason: string; status: 'pending' | 'approved' | 'rejected';
  admin_note: string | null; created_at: string; decided_at: string | null;
  student?: string; reg_no?: string; room_no?: number | null;
}

export interface Ticket {
  id: number; type: 'enquiry' | 'complaint'; category: string; description: string;
  status: 'open' | 'in_progress' | 'resolved'; admin_response: string | null; created_at: string; updated_at: string;
  student?: string; reg_no?: string; room_no?: number | null;
}

export interface StudentRow {
  id: number; reg_no: string; first_name: string; middle_name: string; last_name: string; gender: string;
  contact_no: string; email: string; created_at: string; booking_id: number | null; room_no: number | null; seater?: number | null;
  course: string | null; stay_from: string | null; duration_months: number | null;
}

export interface Counts { students: number; rooms: number; booked: number; courses: number }
