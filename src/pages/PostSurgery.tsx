import React, { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/contexts/AuthContext'
import { analyzeImage } from '@/lib/supabase'

export default function PostSurgery() {
  const [biomarker, setBiomarker] = useState('')
  const [notes, setNotes] = useState('')
  const [timeline, setTimeline] = useState<any[]>([])
  const { toast } = useToast()
  const { profile } = useAuth()
  const [followUpFile, setFollowUpFile] = useState<File | null>(null)

  const handleFollowUpFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    if (f) setFollowUpFile(f)
  }

  const runFollowUpAnalysis = async () => {
    if (!followUpFile) return toast({ title: 'No file', description: 'Please select an image', variant: 'destructive' })
    if (!profile) return toast({ title: 'Login required', description: 'Please login to run analysis', variant: 'destructive' })
    try {
      const { data, error } = await analyzeImage(followUpFile, profile.id, profile.id)
      if (error) throw error
      toast({ title: 'Analysis started', description: 'Follow-up image uploaded and analysis started' })
    } catch (err: any) {
      toast({ title: 'Analysis failed', description: err?.message || String(err), variant: 'destructive' })
    }
  }

  const addEntry = () => {
    if (!biomarker && !notes) return
    const entry = { date: new Date().toISOString(), biomarker, notes }
    setTimeline([entry, ...timeline])
    setBiomarker('')
    setNotes('')
    toast({ title: 'Entry added' })
  }

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-3xl mx-auto">
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Post-surgery Monitoring</CardTitle>
            <CardDescription>Track biomarkers, symptoms, and follow-up imaging to monitor recurrence.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <Input placeholder="Biomarker reading (e.g. CRP: 4.2)" value={biomarker} onChange={(e) => setBiomarker(e.target.value)} />
              <Input placeholder="Notes / symptoms" value={notes} onChange={(e) => setNotes(e.target.value)} />
              <Button onClick={addEntry}>Add to Timeline</Button>
              <div className="mt-4">
                <Label>Upload follow-up image</Label>
                <Input type="file" accept="image/*" onChange={handleFollowUpFile} />
                <Button className="mt-2" onClick={runFollowUpAnalysis}>Run Follow-up Analysis</Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Timeline</CardTitle>
            <CardDescription>Recent monitoring entries</CardDescription>
          </CardHeader>
          <CardContent>
            {timeline.length === 0 ? (
              <p className="text-sm text-muted-foreground">No entries yet</p>
            ) : (
              <ul className="space-y-3">
                {timeline.map((t,i) => (
                  <li key={i} className="p-3 border rounded">
                    <div className="text-sm text-muted-foreground">{new Date(t.date).toLocaleString()}</div>
                    <div><strong>{t.biomarker}</strong></div>
                    <div className="text-sm">{t.notes}</div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
