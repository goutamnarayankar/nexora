import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const supabaseUrl = Deno.env.get('SUPABASE_URL')!
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})

// Database types
export interface Profile {
  id: string
  email: string
  full_name: string
  role: 'admin' | 'doctor' | 'patient'
  phone?: string
  specialty?: string
  license_number?: string
  assigned_doctor_id?: string
  created_at: string
  updated_at: string
  is_active: boolean
}

export interface Patient {
  id: string
  profile_id: string
  patient_id: string
  date_of_birth?: string
  gender?: string
  medical_history?: string
  allergies?: string
  emergency_contact_name?: string
  emergency_contact_phone?: string
  created_at: string
  updated_at: string
  profile?: Profile
}

export interface MedicalImage {
  id: string
  patient_id: string
  uploaded_by: string
  file_name: string
  file_path: string
  file_size?: number
  mime_type?: string
  image_type?: string
  upload_date: string
  description?: string
}

export interface AnalysisResult {
  id: string
  image_id: string
  patient_id: string
  analyzed_by?: string
  status: 'pending' | 'processing' | 'completed' | 'failed'
  risk_level?: 'low' | 'medium' | 'high'
  confidence_score?: number
  adhesion_detected?: boolean
  ai_analysis?: string
  gemini_report?: string
  created_at: string
  completed_at?: string
  processing_time_ms?: number
}

export interface Notification {
  id: string
  recipient_id: string
  sender_id?: string
  analysis_id?: string
  title: string
  message: string
  notification_type: string
  status: 'unread' | 'read' | 'dismissed'
  priority: number
  created_at: string
  read_at?: string
}

// Helper functions
export async function createProfile(userData: {
  email: string
  password: string
  full_name: string
  role: 'admin' | 'doctor' | 'patient'
  phone?: string
  specialty?: string
  license_number?: string
  assigned_doctor_id?: string
}) {
  try {
    // Create auth user
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email: userData.email,
      password: userData.password,
      email_confirm: true,
      user_metadata: {
        full_name: userData.full_name,
        role: userData.role
      }
    })

    if (authError) throw authError

    // Update profile with additional data
    const { data: profileData, error: profileError } = await supabaseAdmin
      .from('profiles')
      .update({
        phone: userData.phone,
        specialty: userData.specialty,
        license_number: userData.license_number,
        assigned_doctor_id: userData.assigned_doctor_id
      })
      .eq('id', authData.user.id)
      .select()
      .single()

    if (profileError) throw profileError

    // If it's a patient, create patient record
    if (userData.role === 'patient') {
      const { data: patientIdData } = await supabaseAdmin
        .rpc('generate_patient_id')

      await supabaseAdmin
        .from('patients')
        .insert({
          profile_id: authData.user.id,
          patient_id: patientIdData,
        })
    }

    return { user: authData.user, profile: profileData }
  } catch (error) {
    throw error
  }
}

export async function getPatientsByDoctor(doctorId: string) {
  const { data, error } = await supabaseAdmin
    .from('patients')
    .select(`
      *,
      profile:profiles(*)
    `)
    .eq('profile.assigned_doctor_id', doctorId)

  if (error) throw error
  return data
}

export async function createNotification(notification: {
  recipient_id: string
  sender_id?: string
  analysis_id?: string
  title: string
  message: string
  notification_type?: string
  priority?: number
}) {
  const { data, error } = await supabaseAdmin
    .from('notifications')
    .insert(notification)
    .select()
    .single()

  if (error) throw error
  return data
}