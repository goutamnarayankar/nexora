import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Heart, 
  Upload, 
  Activity,
  FileText,
  User,
  Settings,
  Camera,
  Brain,
  AlertTriangle,
  CheckCircle,
  Clock
} from "lucide-react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import PreSurgery from '@/pages/PreSurgery'
import DuringSurgery from '@/pages/DuringSurgery'
import PostSurgery from '@/pages/PostSurgery'
import { useToast } from "@/hooks/use-toast";
import { useAuth } from '@/contexts/AuthContext'
import { analyzeImage, getAnalysisResults, getImageUrl, AnalysisResult, MedicalImage, saveDoctorReportCopy } from '@/lib/supabase'

const PatientDashboard = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  type JoinedAnalysis = AnalysisResult & { medical_images?: MedicalImage[] }
  const [analysisResults, setAnalysisResults] = useState<JoinedAnalysis[]>([])
  const [selectedResult, setSelectedResult] = useState<JoinedAnalysis | null>(null)
  const [selectedImageUrl, setSelectedImageUrl] = useState<string | null>(null)
  const [selectedPdfUrl, setSelectedPdfUrl] = useState<string | null>(null)
  const { profile } = useAuth()
  const { toast } = useToast();

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
    }
  };

  const handleAnalyze = async () => {
    if (!selectedFile) {
      toast({
        title: "No file selected",
        description: "Please select an image file to analyze.",
        variant: "destructive",
      });
      return;
    }

    if (!profile) {
      toast({ title: 'Not authenticated', description: 'Please login to analyze images', variant: 'destructive' })
      return
    }

    setIsAnalyzing(true)
    try {
      const { data, error } = await analyzeImage(selectedFile as File, profile.id, profile.id)
      if (error) {
        toast({ title: 'Analysis failed', description: error.message || JSON.stringify(error), variant: 'destructive' })
      } else {
        toast({ title: 'Analysis started', description: 'Image has been uploaded and is being analyzed' })
        // Refresh results and poll until completed (or timeout)
        await loadResults()
        const start = Date.now()
        const timeout = 60_000 // 60 seconds
        let found: JoinedAnalysis | undefined
        while (Date.now() - start < timeout) {
          await new Promise(r => setTimeout(r, 2000))
          const fresh = await getAnalysisResults(profile.id) as JoinedAnalysis[]
          setAnalysisResults(fresh)
          found = fresh.find(a => a.status === 'completed' || a.status === 'failed')
          if (found) break
        }
        if (found) {
          setSelectedResult(found)
          toast({ title: 'Analysis completed', description: 'Results are ready' })
        } else {
          toast({ title: 'Analysis pending', description: 'Processing is taking longer than expected. Check back later.' })
        }
      }
    } catch (err) {
      toast({ title: 'Error', description: (err as any).message || 'Unexpected error', variant: 'destructive' })
    } finally {
      setIsAnalyzing(false)
    }
  };

  const loadResults = async () => {
    if (!profile) return
    try {
      const results = await getAnalysisResults(profile.id)
      setAnalysisResults(results || [])
    } catch (err) {
      console.error('Failed to load analysis results', err)
    }
  }

  useEffect(() => {
    if (profile) loadResults()
  }, [profile])

  // When a result is selected, try to resolve its image URL for preview
  useEffect(() => {
    let mounted = true
    const fetchUrl = async () => {
      if (!selectedResult) {
        setSelectedImageUrl(null)
        return
      }
      const filePath = selectedResult.medical_images?.[0]?.file_path
      if (!filePath) {
        setSelectedImageUrl(null)
        return
      }
      try {
        const url = await getImageUrl(filePath)
        if (mounted) setSelectedImageUrl(url)
      } catch (err) {
        console.error('Failed to resolve image url', err)
        if (mounted) setSelectedImageUrl(null)
      }

      // resolve pdf if available
      const pdfPath = selectedResult.pdf_path
      if (pdfPath) {
        try {
          const purl = await getImageUrl(pdfPath)
          if (mounted) setSelectedPdfUrl(purl)
        } catch (err) {
          console.error('Failed to resolve pdf url', err)
          if (mounted) setSelectedPdfUrl(null)
        }
      } else {
        if (mounted) setSelectedPdfUrl(null)
      }
    }
    fetchUrl()
    return () => { mounted = false }
  }, [selectedResult])

  const handleViewReports = () => {
    toast({
      title: "Supabase Integration Required",
      description: "Connect to Supabase to enable report viewing features.",
      variant: "destructive",
    });
  };

  const generatePlaintextReport = (r: JoinedAnalysis) => {
    // Build a readable plain-text report from stored analysis fields
    const lines: string[] = []
    lines.push(`Patient ID: ${r.patient_id}`)
    lines.push(`Analysis ID: ${r.id}`)
    lines.push(`Created At: ${new Date(r.created_at).toLocaleString()}`)
    lines.push(`Status: ${r.status}`)
    lines.push(`Risk Level: ${r.risk_level ?? 'N/A'}`)
    lines.push(`Confidence: ${r.confidence_score ?? 'N/A'}`)
    lines.push(`Adhesion Detected: ${r.adhesion_detected ? 'Yes' : 'No'}`)
    lines.push('')
    if (r.ai_analysis) {
      try {
        const parsed = typeof r.ai_analysis === 'string' ? JSON.parse(r.ai_analysis) : r.ai_analysis
        lines.push('AI Analysis Details:')
        lines.push(JSON.stringify(parsed, null, 2))
      } catch (e) {
        lines.push('AI Analysis:')
        lines.push(String(r.ai_analysis))
      }
    }
    lines.push('')
    if (r.gemini_report) {
      lines.push('AI Report (Gemini):')
      lines.push(String(r.gemini_report))
    }
    return lines.join('\n')
  }

  const downloadReport = async (r: JoinedAnalysis) => {
    const txt = generatePlaintextReport(r)
    const blob = new Blob([txt], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `analysis_report_${r.id}.txt`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  const downloadAndSaveForDoctor = async (r: JoinedAnalysis) => {
    if (!profile) return toast({ title: 'Not authenticated', description: 'Please login', variant: 'destructive' })
    if (!r.pdf_path) return toast({ title: 'No PDF', description: 'No server PDF available for this analysis', variant: 'destructive' })
    try {
      // fetch the PDF bytes from storage (using the public/signed URL)
      const pdfUrl = await getImageUrl(r.pdf_path)
      if (!pdfUrl) throw new Error('Unable to resolve PDF URL')
      const res = await fetch(pdfUrl)
      if (!res.ok) throw new Error('Failed to download PDF')
      const blob = await res.blob()

      // trigger patient download
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `analysis_report_${r.id}.pdf`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)

      // attempt to save a copy for assigned doctor
      const doctorId = profile.assigned_doctor_id || (r as any)?.assigned_doctor_id
      if (doctorId) {
        const savedPath = await saveDoctorReportCopy(doctorId, r.id, blob)
        if (savedPath) {
          toast({ title: 'Saved for doctor', description: 'A copy of the PDF was saved to the doctor portal.' })
        } else {
          toast({ title: 'Saved locally', description: 'Downloaded but failed to save a copy for doctor (see console).' })
        }
      } else {
        toast({ title: 'Downloaded', description: 'Report downloaded. No assigned doctor to save a copy for.' })
      }
    } catch (err: any) {
      console.error('downloadAndSaveForDoctor error', err)
      toast({ title: 'Failed', description: err?.message || 'Unable to download/save report', variant: 'destructive' })
    }
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-10 h-10 gradient-patient rounded-lg flex items-center justify-center">
                <Heart className="w-6 h-6 text-patient-foreground" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">Patient Portal</h1>
                <p className="text-sm text-muted-foreground">John Smith - Patient ID: P001</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <Button variant="outline" size="icon">
                <User className="w-4 h-4" />
              </Button>
              <Button variant="outline" size="icon">
                <Settings className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* Status Overview */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <Card className="card-elevated">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium">Total Scans</CardTitle>
                <Camera className="w-4 h-4 text-primary" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">12</div>
              <p className="text-xs text-muted-foreground">
                Since registration
              </p>
            </CardContent>
          </Card>

          <Card className="card-elevated">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium">Last Scan</CardTitle>
                <Clock className="w-4 h-4 text-muted-foreground" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">3d</div>
              <p className="text-xs text-muted-foreground">
                ago
              </p>
            </CardContent>
          </Card>

          <Card className="card-elevated">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium">Risk Status</CardTitle>
                <CheckCircle className="w-4 h-4 text-success" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-success">Low</div>
              <p className="text-xs text-muted-foreground">
                Current risk level
              </p>
            </CardContent>
          </Card>

          <Card className="card-elevated">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium">Assigned Doctor</CardTitle>
                <Activity className="w-4 h-4 text-doctor" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-lg font-bold">Dr. Johnson</div>
              <p className="text-xs text-muted-foreground">
                Cardiology
              </p>
            </CardContent>
          </Card>
        </div>

        {/* AI Workflow Tabs - Pre / During / Post Surgery (patient-only workflow) */}
        <Card className="card-elevated mb-8">
          <CardHeader>
            <CardTitle>AI Analysis Workflow</CardTitle>
            <CardDescription>Pre-surgery, Intra-operative, and Post-surgery tools for patients</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="pre">
              <TabsList>
                <TabsTrigger value="pre">Pre-Surgery</TabsTrigger>
                <TabsTrigger value="during">During Surgery</TabsTrigger>
                <TabsTrigger value="post">Post-Surgery</TabsTrigger>
              </TabsList>
              <TabsContent value="pre">
                <div className="py-4">
                  <PreSurgery />
                </div>
              </TabsContent>
              <TabsContent value="during">
                <div className="py-4">
                  <DuringSurgery />
                </div>
              </TabsContent>
              <TabsContent value="post">
                <div className="py-4">
                  <PostSurgery />
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Recent Reports */}
        <Card className="card-elevated">
          <CardHeader>
            <CardTitle>Recent Analysis Results</CardTitle>
            <CardDescription>Your latest adhesion detection reports</CardDescription>
          </CardHeader>
            <CardContent className="space-y-4">
            {analysisResults.length === 0 ? (
              <p className="text-sm text-muted-foreground">No analysis results yet.</p>
            ) : (
              analysisResults.map((r) => (
                <div key={r.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="flex items-center space-x-4">
                    <div className="w-12 h-12 bg-muted rounded-lg flex items-center justify-center">
                      <Camera className="w-6 h-6 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="font-medium">{r.medical_images?.[0]?.file_name || `Scan ${r.id}`}</p>
                      <p className="text-sm text-muted-foreground">Analyzed on {new Date(r.created_at).toLocaleString()}</p>
                      <p className="text-sm text-muted-foreground">Confidence: {r.confidence_score ?? 'N/A'}</p>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    {r.risk_level === 'low' ? (
                      <Badge variant="default" className="bg-success text-success-foreground">
                        <CheckCircle className="w-3 h-3 mr-1" />
                        Normal
                      </Badge>
                    ) : r.risk_level === 'medium' ? (
                      <Badge variant="secondary">
                        <Clock className="w-3 h-3 mr-1" />
                        Reviewing
                      </Badge>
                    ) : (
                      <Badge variant="destructive">
                        <AlertTriangle className="w-3 h-3 mr-1" />
                        High Risk
                      </Badge>
                    )}
                    <Button variant="outline" size="sm" onClick={() => setSelectedResult(r)}>
                      View
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => {
                      // open a quick generated report in a new window
                      const txt = generatePlaintextReport(r as JoinedAnalysis)
                      const w = window.open('', '_blank')
                      if (w) {
                        w.document.title = `Analysis ${r.id}`
                        const pre = w.document.createElement('pre')
                        pre.style.whiteSpace = 'pre-wrap'
                        pre.textContent = txt
                        w.document.body.appendChild(pre)
                      }
                    }}>
                      Generate Report
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => downloadReport(r as JoinedAnalysis)}>
                      Download
                    </Button>
                    <Button variant="default" size="sm" onClick={() => downloadAndSaveForDoctor(r as JoinedAnalysis)}>
                      Download & Save for Doctor
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
            </Card>

        {/* Result Modal */}
        {selectedResult && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
            <div className="bg-card p-6 rounded-lg w-11/12 max-w-2xl">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold">Analysis Report</h3>
                <Button variant="ghost" onClick={() => setSelectedResult(null)}>Close</Button>
              </div>

              <div className="space-y-4">
                {selectedImageUrl && (
                  <div className="mb-4">
                    <img src={selectedImageUrl} alt="scan preview" className="max-h-56 w-full object-contain rounded" />
                    <div className="mt-2 flex space-x-2">
                      <Button size="sm" variant="ghost" onClick={() => window.open(selectedImageUrl, '_blank')}>Open Image</Button>
                      <Button size="sm" variant="outline" onClick={() => {
                        // download original image
                        const a = document.createElement('a')
                        a.href = selectedImageUrl
                        a.download = selectedResult?.medical_images?.[0]?.file_name || `scan_${selectedResult?.id}.jpg`
                        document.body.appendChild(a)
                        a.click()
                        a.remove()
                      }}>Download Image</Button>
                    </div>
                  </div>
                )}
                <div>
                  <strong>Risk Level:</strong> {selectedResult.risk_level || 'N/A'}
                </div>
                <div>
                  <strong>Confidence:</strong> {selectedResult.confidence_score ?? 'N/A'}
                </div>
                <div>
                  <strong>AI Analysis:</strong>
                  <pre className="whitespace-pre-wrap text-sm mt-2 bg-muted p-2 rounded">{selectedResult.ai_analysis ? selectedResult.ai_analysis : 'No AI analysis available.'}</pre>
                </div>
                <div>
                  <strong>AI Report (Gemini):</strong>
                  <pre className="whitespace-pre-wrap text-sm mt-2 bg-muted p-2 rounded">{selectedResult.gemini_report ? selectedResult.gemini_report : 'No AI report available.'}</pre>
                  {selectedPdfUrl && (
                    <div className="mt-3">
                      <div className="flex items-center space-x-2">
                        <Button size="sm" onClick={() => window.open(selectedPdfUrl, '_blank')}>Download PDF (IEEE)</Button>
                        <Button size="sm" variant="default" onClick={() => downloadAndSaveForDoctor(selectedResult as JoinedAnalysis)}>Download & Save for Doctor</Button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PatientDashboard;