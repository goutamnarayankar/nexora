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

    // Create default admin account
    const adminEmail = 'admin@nexora.ai'
    const adminPassword = 'NexoraAdmin2024!'
    
    // Check if admin already exists
    const { data: existingAdmin } = await supabase
      .from('profiles')
      .select('id')
      .eq('email', adminEmail)
      .eq('role', 'admin')
      .single()

    if (existingAdmin) {
      return new Response(
        JSON.stringify({ 
          message: 'Admin account already exists',
          email: adminEmail 
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Create admin user
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: adminEmail,
      password: adminPassword,
      email_confirm: true,
      user_metadata: {
        full_name: 'NEXORA System Administrator',
        role: 'admin'
      }
    })

    if (authError) {
      throw new Error(`Admin creation failed: ${authError.message}`)
    }

    // Update profile
    await supabase
      .from('profiles')
      .update({
        full_name: 'NEXORA System Administrator',
        role: 'admin'
      })
      .eq('id', authData.user.id)

    // Create sample doctor
    const { data: doctorAuth, error: doctorError } = await supabase.auth.admin.createUser({
      email: 'doctor@nexora.ai',
      password: 'NexoraDoc2024!',
      email_confirm: true,
      user_metadata: {
        full_name: 'Dr. Sarah Johnson',
        role: 'doctor'
      }
    })

    if (!doctorError && doctorAuth) {
      await supabase
        .from('profiles')
        .update({
          full_name: 'Dr. Sarah Johnson',
          role: 'doctor',
          specialty: 'Cardiology',
          license_number: 'MD12345'
        })
        .eq('id', doctorAuth.user.id)
    }

    // Create sample patient
    const { data: patientAuth, error: patientError } = await supabase.auth.admin.createUser({
      email: 'patient@nexora.ai',
      password: 'NexoraPat2024!',
      email_confirm: true,
      user_metadata: {
        full_name: 'John Smith',
        role: 'patient'
      }
    })

    if (!patientError && patientAuth && doctorAuth?.user) {
      await supabase
        .from('profiles')
        .update({
          full_name: 'John Smith',
          role: 'patient',
          assigned_doctor_id: doctorAuth.user.id
        })
        .eq('id', patientAuth.user.id)

      // Generate patient ID and create patient record
      const { data: patientIdData } = await supabase.rpc('generate_patient_id')
      
      await supabase
        .from('patients')
        .insert({
          profile_id: patientAuth.user.id,
          patient_id: patientIdData,
          date_of_birth: '1985-06-15',
          gender: 'Male',
          medical_history: 'Previous laparoscopic surgery in 2020',
          emergency_contact_name: 'Jane Smith',
          emergency_contact_phone: '+1234567890'
        })
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Default accounts created successfully',
        accounts: [
          { email: adminEmail, password: adminPassword, role: 'admin' },
          { email: 'doctor@nexora.ai', password: 'NexoraDoc2024!', role: 'doctor' },
          { email: 'patient@nexora.ai', password: 'NexoraPat2024!', role: 'patient' }
        ]
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Setup error:', error)
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred'
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})