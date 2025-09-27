import React, { useState, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/hooks/use-toast'
import { analyzeImage } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import HeatmapOverlay from '@/components/HeatmapOverlay'

export default function PreSurgery() {
  const [file, setFile] = useState<File | null>(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [heatmap, setHeatmap] = useState<any>(null)
  const { toast } = useToast()
  const { profile } = useAuth() as any

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (f) setFile(f)
  }

  const handleAnalyze = async () => {
    if (!file) return toast({ title: 'No file', description: 'Please select an image', variant: 'destructive' })
  if (!profile) return toast({ title: 'Login required', description: 'Please login to run analysis', variant: 'destructive' })
    setIsAnalyzing(true)
    try {
      // call existing analyzeImage; server simulates CNN
      const { data, error } = await analyzeImage(file, profile.id, profile.id)
      if (error) throw error
      // server returns analysis; use detailed_analysis.regions_of_interest if present
      const analysis = data?.analysis || data
      const regions = analysis?.detailed_analysis?.regions_of_interest || []
      setHeatmap(regions)
      toast({ title: 'Analysis Complete', description: 'Heatmap generated' })
    } catch (err: any) {
      toast({ title: 'Analysis failed', description: err?.message || String(err), variant: 'destructive' })
    } finally {
      setIsAnalyzing(false)
    }
  }

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-3xl mx-auto">
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Pre-surgery Adhesion Risk Prediction</CardTitle>
            <CardDescription>Upload imaging scans to predict adhesion-prone zones.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <Label>Imaging file (JPEG/PNG)</Label>
                <Input type="file" accept="image/*" onChange={handleFile} />
              </div>
              <div>
                <Button onClick={handleAnalyze} disabled={isAnalyzing || !file}>
                  {isAnalyzing ? 'Analyzing...' : 'Run Pre-surgery Analysis'}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Heatmap</CardTitle>
            <CardDescription>Regions of interest highlighted from AI prediction</CardDescription>
          </CardHeader>
          <CardContent>
            <HeatmapOverlay regions={heatmap} file={file} />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
