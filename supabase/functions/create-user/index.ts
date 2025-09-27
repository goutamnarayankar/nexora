import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'

const supabaseUrl = Deno.env.get('SUPABASE_URL')!
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseServiceKey)
    
    const { userData } = await req.json()

    // Validate input
    if (!userData.email || !userData.password || !userData.full_name || !userData.role) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Create auth user
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: userData.email,
      password: userData.password,
      email_confirm: true,
      user_metadata: {
        full_name: userData.full_name,
        role: userData.role
      }
    })

    if (authError) {
      throw new Error(`User creation failed: ${authError.message}`)
    }

    // Update profile with additional data
    const { data: profileData, error: profileError } = await supabase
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

    if (profileError) {
      throw new Error(`Profile update failed: ${profileError.message}`)
    }

    // If it's a patient, create patient record
    if (userData.role === 'patient') {
      const { data: patientIdData, error: patientIdError } = await supabase
        .rpc('generate_patient_id')

      if (patientIdError) {
        throw new Error(`Patient ID generation failed: ${patientIdError.message}`)
      }

      const { error: patientError } = await supabase
        .from('patients')
        .insert({
          profile_id: authData.user.id,
          patient_id: patientIdData,
          date_of_birth: userData.date_of_birth,
          gender: userData.gender,
          medical_history: userData.medical_history,
          allergies: userData.allergies,
          emergency_contact_name: userData.emergency_contact_name,
          emergency_contact_phone: userData.emergency_contact_phone
        })

      if (patientError) {
        throw new Error(`Patient record creation failed: ${patientError.message}`)
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        user: authData.user,
        profile: profileData,
        message: `${userData.role} account created successfully`
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('User creation error:', error)
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred'
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})