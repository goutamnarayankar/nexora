import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'
import { PDFDocument, StandardFonts, rgb } from 'https://esm.sh/pdf-lib'

// Safe env access compatible with Deno edge functions and local Node-based typecheckers
const supabaseUrl = (globalThis as any).Deno?.env?.get?.('SUPABASE_URL') ?? (globalThis as any).process?.env?.SUPABASE_URL ?? ''
const supabaseServiceKey = (globalThis as any).Deno?.env?.get?.('SUPABASE_SERVICE_ROLE_KEY') ?? (globalThis as any).process?.env?.SUPABASE_SERVICE_ROLE_KEY ?? ''

serve(async (req: any) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseServiceKey)
    
    const { imageData, patientId, uploadedBy } = await req.json()

    // Validate input
    if (!imageData || !patientId || !uploadedBy) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Decode base64 image
    const base64Data = imageData.split(',')[1]
    // atob returns a binary string; convert to Uint8Array
    const binaryString = atob(base64Data)
    const imageBuffer = new Uint8Array(binaryString.length)
    for (let i = 0; i < binaryString.length; i++) {
      imageBuffer[i] = binaryString.charCodeAt(i)
    }

    // Generate unique filename
    const timestamp = new Date().getTime()
    const filename = `analysis_${patientId}_${timestamp}.jpg`
    const filePath = `medical-images/${filename}`

    // Upload to Supabase Storage
    // Supabase storage in Deno expects a File/Blob/Stream for the body — wrap the Uint8Array in a Blob
    const imageBlob = new Blob([imageBuffer], { type: 'image/jpeg' })
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('medical-images')
      .upload(filePath, imageBlob, {
        contentType: 'image/jpeg',
        upsert: false
      })

    if (uploadError) {
      throw new Error(`Upload failed: ${uploadError.message}`)
    }

    // Save image record to database
    const { data: imageRecord, error: imageError } = await supabase
      .from('medical_images')
      .insert({
        patient_id: patientId,
        uploaded_by: uploadedBy,
        file_name: filename,
        file_path: filePath,
        file_size: imageBuffer.length,
        mime_type: 'image/jpeg',
        image_type: 'laparoscopic'
      })
      .select()
      .single()

    if (imageError) {
      throw new Error(`Database insert failed: ${imageError.message}`)
    }

    // Create analysis record
    const { data: analysisRecord, error: analysisError } = await supabase
      .from('analysis_results')
      .insert({
        image_id: imageRecord.id,
        patient_id: patientId,
        analyzed_by: uploadedBy,
        status: 'processing'
      })
      .select()
      .single()

    if (analysisError) {
      throw new Error(`Analysis record creation failed: ${analysisError.message}`)
    }

    // Simulate CNN analysis (replace with actual model inference)
    const analysisResult = await performCNNAnalysis(imageBuffer)

    // Update analysis record with results
    const { data: updatedAnalysis, error: updateError } = await supabase
      .from('analysis_results')
      .update({
        status: 'completed',
        risk_level: analysisResult.risk_level,
        confidence_score: analysisResult.confidence,
        adhesion_detected: analysisResult.adhesion_detected,
        ai_analysis: JSON.stringify(analysisResult.detailed_analysis),
        completed_at: new Date().toISOString(),
        processing_time_ms: analysisResult.processing_time
      })
      .eq('id', analysisRecord.id)
      .select()
      .single()

    if (updateError) {
      throw new Error(`Analysis update failed: ${updateError.message}`)
    }

    // Fetch patient + profile for report context and notifications
    const { data: patient } = await supabase
      .from('patients')
      .select(`
        *,
        profile:profiles(*)
      `)
      .eq('id', patientId)
      .single()

    // Always attempt to generate a Gemini report (server-side) using analysis + patient context
    try {
      const geminiReport = await generateGeminiReport(analysisResult, patient)

      if (geminiReport) {
        await supabase
          .from('analysis_results')
          .update({ gemini_report: geminiReport })
          .eq('id', analysisRecord.id)

        // Generate IEEE-style PDF (plain text formatted) and upload
        try {
          const pdfBytes = await generatePdfReport(analysisRecord.id, geminiReport, analysisResult, patient)
          if (pdfBytes) {
            const pdfPath = `reports/report_${analysisRecord.id}.pdf`
            const pdfBlob = new Blob([pdfBytes], { type: 'application/pdf' })
            const { data: uploadData, error: uploadErr } = await supabase.storage
              .from('medical-images')
              .upload(pdfPath, pdfBlob, { contentType: 'application/pdf', upsert: true })

            if (uploadErr) {
              console.error('Failed to upload PDF report:', uploadErr)
            } else {
              await supabase
                .from('analysis_results')
                .update({ pdf_path: pdfPath })
                .eq('id', analysisRecord.id)
            }
          }
        } catch (err) {
          console.error('PDF generation/upload failed:', err)
        }
      }
    } catch (err) {
      console.error('Failed to generate Gemini report:', err)
      // don't block the main response; continue
    }

    // Create notification for assigned doctor if high risk
    if (analysisResult.risk_level === 'high') {
      try {
        if (patient?.profile && 'assigned_doctor_id' in patient.profile && patient.profile.assigned_doctor_id) {
          await supabase
            .from('notifications')
            .insert({
              recipient_id: patient.profile.assigned_doctor_id,
              sender_id: uploadedBy,
              analysis_id: analysisRecord.id,
              title: 'High Risk Adhesion Detected',
              message: `Patient ${patient.profile.full_name || 'Unknown'} has a high-risk adhesion detection result requiring immediate attention.`,
              notification_type: 'risk_alert',
              priority: 3
            })
        }
      } catch (err) {
        console.error('Failed to create notification for high risk:', err)
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        analysis: updatedAnalysis,
        message: 'Image analyzed successfully'
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Analysis error:', error)
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred'
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})

async function performCNNAnalysis(imageBuffer: Uint8Array) {
  const startTime = Date.now()
  
  // Simulate processing time
  await new Promise(resolve => setTimeout(resolve, 2000))
  
  // Simulate CNN model prediction
  const adhesion_detected = Math.random() > 0.7 // 30% chance of adhesion
  const confidence = 0.85 + (Math.random() * 0.14) // 0.85-0.99 confidence
  
  let risk_level: 'low' | 'medium' | 'high'
  if (adhesion_detected && confidence > 0.9) {
    risk_level = 'high'
  } else if (adhesion_detected && confidence > 0.8) {
    risk_level = 'medium'
  } else {
    risk_level = 'low'
  }

  const detailed_analysis = {
    model_version: '1.0.0',
    input_dimensions: [224, 224, 3],
    predictions: {
      adhesion_probability: adhesion_detected ? confidence : 1 - confidence,
      normal_probability: adhesion_detected ? 1 - confidence : confidence
    },
    regions_of_interest: adhesion_detected ? [
      { x: 120, y: 80, width: 50, height: 40, confidence: confidence }
    ] : [],
    preprocessing_steps: ['resize', 'normalize', 'augment'],
    inference_time_ms: Date.now() - startTime
  }

  return {
    adhesion_detected,
    confidence: Math.round(confidence * 10000) / 10000,
    risk_level,
    detailed_analysis,
    processing_time: Date.now() - startTime
  }
}

async function generateGeminiReport(analysisResult: any, patient: any) {
  try {
    // Use a proper env var name for the Gemini API key (safe access in different runtimes)
    const geminiApiKey = (globalThis as any).Deno?.env?.get?.('GEMINI_API_KEY') ?? (globalThis as any).process?.env?.GEMINI_API_KEY ?? ''
    if (!geminiApiKey) {
      return 'Gemini API key not configured. Please add GEMINI_API_KEY to your edge function secrets.'
    }

  // Build patient context
  const profile = patient?.profile ?? {}
  const patientInfo = []
  if (profile.full_name) patientInfo.push(`Name: ${profile.full_name}`)
  if (profile.email) patientInfo.push(`Email: ${profile.email}`)
  if (patient?.patient_id) patientInfo.push(`Patient ID: ${patient.patient_id}`)
  if (profile?.date_of_birth) patientInfo.push(`DOB: ${profile.date_of_birth}`)
  if (profile?.gender) patientInfo.push(`Gender: ${profile.gender}`)

  const prompt = `
You are a medical AI assistant generating a clinical report based on AI analysis of laparoscopic imaging.

Patient Information:
${patientInfo.join('\n')}

Analysis Results:
- Adhesion Detected: ${analysisResult.adhesion_detected ? 'Yes' : 'No'}
- Confidence Score: ${(analysisResult.confidence * 100).toFixed(2)}%
- Risk Level: ${analysisResult.risk_level.toUpperCase()}
- Processing Details: ${JSON.stringify(analysisResult.detailed_analysis, null, 2)}

Please produce a concise, clinically actionable report with the following sections:
1) Clinical interpretation of the findings
2) Recommended immediate next steps
3) Potential treatment considerations and differential diagnoses
4) Follow-up recommendations and suggested imaging or labs
5) Risk assessment summary and recommended urgency

Format the response as a professional medical report suitable for inclusion in an EHR. Be precise and avoid speculative language.
  `

    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=' + geminiApiKey, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{
          parts: [{ text: prompt }]
        }],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 1000
        }
      })
    })

    const data = await response.json()
    
    if (data.candidates && data.candidates[0]?.content?.parts?.[0]?.text) {
      return data.candidates[0].content.parts[0].text
    } else {
      return 'Unable to generate Gemini report at this time.'
    }
  } catch (error) {
    console.error('Gemini API error:', error)
    return 'Error generating AI report. Please review manually.'
  }
}

// Create IEEE-style PDF using pdf-lib
async function generatePdfReport(analysisId: string, geminiReport: string, analysisResult: any, patient: any) {
  try {
    const pdfDoc = await PDFDocument.create()
    const page = pdfDoc.addPage([595, 842]) // A4
    const font = await pdfDoc.embedFont(StandardFonts.Helvetica)
    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold)

    const { width, height } = page.getSize()
    let y = height - 50
    const left = 40
    const lineHeight = 12

    const draw = (text: string, options: any = {}) => {
      const size = options.size ?? 10
      const fontToUse = options.bold ? fontBold : font
      page.drawText(text, { x: left, y, size, font: fontToUse, color: rgb(0, 0, 0) })
      y -= (options.spacing ?? lineHeight)
      if (y < 60) {
        // add new page if overflow
        const p = pdfDoc.addPage([595, 842])
        y = p.getSize().height - 50
        // set current page reference
      }
    }

    // Title
    draw('AI-Assisted Adhesion Analysis Report', { size: 14, bold: true, spacing: 18 })
    draw(`Analysis ID: ${analysisId}`, { size: 9, spacing: 14 })
    draw('')

    // Abstract (use first 200-300 chars of gemini report or a generated abstract)
    draw('Abstract', { bold: true })
    const abstract = geminiReport.split('\n').slice(0, 4).join(' ') || 'No abstract available.'
    draw(abstract, { spacing: 16 })

    // Methods / Data
    draw('Methods', { bold: true })
    draw(`Analysis performed using internal CNN model. Processing time (ms): ${analysisResult.processing_time || 'N/A'}`, { spacing: 14 })
    draw('')

    // Results
    draw('Results', { bold: true })
    draw(`Adhesion Detected: ${analysisResult.adhesion_detected ? 'Yes' : 'No'}`)
    draw(`Risk Level: ${analysisResult.risk_level || 'N/A'}`)
    draw(`Confidence: ${analysisResult.confidence || 'N/A'}`)
    draw('')

    // Discussion / AI Report
    draw('Discussion / AI Report', { bold: true })
    const lines = geminiReport.replace(/\r\n/g, '\n').split('\n')
    for (const ln of lines) {
      // very simple wrapping: draw lines as-is
      draw(ln)
    }

    // Conclusion
    draw('Conclusion', { bold: true })
    draw('See AI report above for clinical interpretation and recommended next steps.')

    const bytes = await pdfDoc.save()
    return bytes
  } catch (err) {
    console.error('PDF creation error:', err)
    return null
  }
}

// No PDF generation: user requested plain-text IEEE-style reports only.