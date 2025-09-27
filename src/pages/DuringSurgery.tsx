import React, { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import OverlaySimulator from '@/components/OverlaySimulator'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/contexts/AuthContext'
import { analyzeImage } from '@/lib/supabase'

export default function DuringSurgery() {
  const [file, setFile] = useState<File | null>(null)
  const { toast } = useToast()
  const { profile } = useAuth()
  const [isAnalyzing, setIsAnalyzing] = useState(false)

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (f) setFile(f)
  }

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-4xl mx-auto">
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>During Surgery — Video Augmentation</CardTitle>
            <CardDescription>Upload laparoscopic video to simulate real-time overlays highlighting adhesion-prone areas.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <Input type="file" accept="video/*" onChange={handleFile} />
                  {file && profile && (
                    <p className="text-xs text-muted-foreground">Ready to simulate intra-operative overlays for {profile.full_name}</p>
                  )}
              <div className="mt-2">
                <Button disabled={!file || !profile || isAnalyzing} onClick={async () => {
                  if (!file) return toast({ title: 'No video', description: 'Please upload a video', variant: 'destructive' })
                  if (!profile) return toast({ title: 'Login', description: 'Please login to analyze', variant: 'destructive' })
                  setIsAnalyzing(true)
                  try {
                    // Capture first frame from video file
                    const url = URL.createObjectURL(file)
                    const video = document.createElement('video')
                    video.src = url
                    await new Promise((res, rej) => { video.addEventListener('loadeddata', res); video.addEventListener('error', rej) })
                    video.currentTime = 0
                    await new Promise((res) => setTimeout(res, 200))
                    const canvas = document.createElement('canvas')
                    canvas.width = video.videoWidth || 640
                    canvas.height = video.videoHeight || 480
                    const ctx = canvas.getContext('2d')!
                    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
                    const blob: Blob | null = await new Promise(r => canvas.toBlob(r, 'image/jpeg'))
                    if (!blob) throw new Error('Failed to capture frame')
                    const imageFile = new File([blob], `frame_${Date.now()}.jpg`, { type: 'image/jpeg' })
                    const { data, error } = await analyzeImage(imageFile, profile.id, profile.id)
                    if (error) throw error
                    toast({ title: 'Analysis started', description: 'Video frame uploaded and analysis started' })
                  } catch (err: any) {
                    console.error('During analysis error', err)
                    toast({ title: 'Analysis failed', description: err?.message || String(err), variant: 'destructive' })
                  } finally {
                    setIsAnalyzing(false)
                  }
                }}>{isAnalyzing ? 'Analyzing...' : 'Run Analysis (capture frame)'}</Button>
              </div>
              <p className="text-sm text-muted-foreground">Video overlay is simulated in-browser using uploaded video.</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Overlay Simulator</CardTitle>
          </CardHeader>
          <CardContent>
            <OverlaySimulator file={file} />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
