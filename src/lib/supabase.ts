import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Missing Supabase environment variables')
}

export const supabase = createClient(supabaseUrl, supabaseKey)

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
  pdf_path?: string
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
export async function signIn(email: string, password: string) {
  const res = await supabase.auth.signInWithPassword({ email, password })
  // Debug log to surface auth responses during development
  console.debug('supabase.signIn result:', { email, res })
  return res
}

export async function signOut() {
  const { error } = await supabase.auth.signOut()
  return { error }
}

export async function getCurrentUser() {
  const { data: { user } } = await supabase.auth.getUser()
  return user
}

export async function getCurrentProfile() {
  const user = await getCurrentUser()
  if (!user) return null

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  if (error) throw error
  return data as Profile
}

export async function createUser(userData: {
  email: string
  password: string
  full_name: string
  role: 'admin' | 'doctor' | 'patient'
  phone?: string
  specialty?: string
  license_number?: string
  assigned_doctor_id?: string
  date_of_birth?: string
  gender?: string
  medical_history?: string
  allergies?: string
  emergency_contact_name?: string
  emergency_contact_phone?: string
}) {
  const { data, error } = await supabase.functions.invoke('create-user', {
    body: { userData }
  })
  return { data, error }
}

export async function analyzeImage(imageFile: File, patientId: string, uploadedBy: string) {
  // Convert file to base64
  const reader = new FileReader()
  const base64Promise = new Promise<string>((resolve) => {
    reader.onload = () => resolve(reader.result as string)
    reader.readAsDataURL(imageFile)
  })
  
  const imageData = await base64Promise

  const { data, error } = await supabase.functions.invoke('analyze-image', {
    body: {
      imageData,
      patientId,
      uploadedBy
    }
  })
  return { data, error }
}

export async function getNotifications(recipientId: string) {
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('recipient_id', recipientId)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data as Notification[]
}

export async function markNotificationAsRead(notificationId: string) {
  const { data, error } = await supabase
    .from('notifications')
    .update({ 
      status: 'read',
      read_at: new Date().toISOString()
    })
    .eq('id', notificationId)

  if (error) throw error
  return data
}

export async function getPatientsByDoctor(doctorId: string) {
  const { data, error } = await supabase
    .from('patients')
    .select(`
      *,
      profile:profiles(*)
    `)
    .eq('profile.assigned_doctor_id', doctorId)

  if (error) throw error
  return data as Patient[]
}

export async function getAnalysisResults(patientId: string) {
  const { data, error } = await supabase
    .from('analysis_results')
    .select(`
      *,
      medical_images(*)
    `)
    .eq('patient_id', patientId)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data as AnalysisResult[]
}

/**
 * Resolve an accessible URL for a stored image. Tries public URL first, falls back to a signed URL.
 * Returns null if the file cannot be resolved.
 */
export async function getImageUrl(filePath: string) {
  try {
    // Try public URL (synchronous helper)
    const pub = supabase.storage.from('medical-images').getPublicUrl(filePath)
    if (pub?.data?.publicUrl) return pub.data.publicUrl

    // Fallback to a signed url (1 hour)
    const { data, error } = await supabase.storage.from('medical-images').createSignedUrl(filePath, 60 * 60)
    if (error) return null
    return data?.signedUrl ?? null
  } catch (err) {
    console.error('Failed to get image url', err)
    return null
  }
}

/**
 * Upload a copy of a PDF report into a doctor-specific folder and notify the doctor.
 * Returns the storage path on success, or null.
 */
export async function saveDoctorReportCopy(doctorId: string | undefined, analysisId: string, fileBlob: Blob) {
  if (!doctorId) throw new Error('No doctorId provided')
  try {
    const filePath = `doctor-portal/${doctorId}/reports/report_${analysisId}.pdf`
    // upload using the anon client - this requires that your storage rules allow authenticated uploads
    const { data, error } = await supabase.storage.from('medical-images').upload(filePath, fileBlob, { contentType: 'application/pdf', upsert: true })
    if (error) throw error

    // Create a notification for the doctor so the doctor portal can surface new reports
    try {
      await supabase.from('notifications').insert({
        recipient_id: doctorId,
        sender_id: null,
        analysis_id: analysisId,
        title: 'New patient report available',
        message: `A new AI-generated report for analysis ${analysisId} is available.`,
        notification_type: 'report_saved',
        priority: 2
      })
    } catch (notifErr) {
      // non-fatal: just log
      console.warn('Failed to create doctor notification', notifErr)
    }

    return filePath
  } catch (err) {
    console.error('saveDoctorReportCopy failed', err)
    return null
  }
}

export async function getDashboardStats(role: string, userId: string) {
  if (role === 'admin') {
    const [doctors, patients, analysesToday] = await Promise.all([
      supabase.from('profiles').select('id').eq('role', 'doctor'),
      supabase.from('profiles').select('id').eq('role', 'patient'),
      supabase.from('analysis_results').select('id').gte('created_at', new Date().toISOString().split('T')[0])
    ])

    return {
      totalDoctors: doctors.data?.length || 0,
      totalPatients: patients.data?.length || 0,
      analysesToday: analysesToday.data?.length || 0,
      systemHealth: 99.9
    }
  } else if (role === 'doctor') {
    const patients = await getPatientsByDoctor(userId)
    const analysisResults = await Promise.all(
      patients.map(p => getAnalysisResults(p.id))
    )
    
    const allResults = analysisResults.flat()
    const pending = allResults.filter(r => r.status === 'pending' || r.status === 'processing').length
    const highRisk = allResults.filter(r => r.risk_level === 'high').length
    const completedToday = allResults.filter(r => 
      r.status === 'completed' && 
      r.completed_at && 
      new Date(r.completed_at).toDateString() === new Date().toDateString()
    ).length

    return {
      myPatients: patients.length,
      pendingReviews: pending,
      highRiskCases: highRisk,
      completedToday
    }
  } else {
    // Patient stats
    const analysisResults = await getAnalysisResults(userId)
    const lastScan = analysisResults[0]
    const daysSinceLastScan = lastScan ? 
      Math.floor((Date.now() - new Date(lastScan.created_at).getTime()) / (1000 * 60 * 60 * 24)) : 0

    return {
      totalScans: analysisResults.length,
      lastScan: daysSinceLastScan,
      riskStatus: analysisResults[0]?.risk_level || 'low',
      assignedDoctor: 'Dr. Johnson' // This would come from the profile
    }
  }
}