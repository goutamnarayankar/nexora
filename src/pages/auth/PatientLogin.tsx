import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Heart, ArrowLeft, UserPlus } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { createUser } from '@/lib/supabase'

const PatientLogin = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const { toast } = useToast();
  const { signIn } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      const res = await signIn(email, password)
      const error = res?.error
      if (error) {
        // Surface full error for diagnostics
        toast({ title: 'Login Failed', description: error.message || JSON.stringify(error), variant: 'destructive' })
        console.error('Patient login error:', res)
      } else {
        toast({ title: 'Login Successful', description: 'Welcome back' })
        navigate('/dashboard/patient')
      }
    } catch (err) {
      toast({ title: 'Login Error', description: 'Unexpected error', variant: 'destructive' })
    }
    
    setIsLoading(false);
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center medical-grid">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <Link to="/" className="inline-flex items-center text-muted-foreground hover:text-foreground transition-smooth">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </Link>
        </div>
        
        <Card className="card-elevated">
          <CardHeader className="text-center">
            <div className="w-16 h-16 gradient-patient rounded-full flex items-center justify-center mx-auto mb-4">
              <Heart className="w-8 h-8 text-patient-foreground" />
            </div>
            <CardTitle className="text-2xl font-bold">Patient Portal</CardTitle>
            <CardDescription>
              Access your medical records and upload images for analysis
            </CardDescription>
          </CardHeader>
          
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="patient@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              
              <Button 
                type="submit" 
                variant="patient" 
                className="w-full" 
                size="lg"
                disabled={isLoading}
              >
                {isLoading ? "Signing In..." : "Sign In"}
              </Button>
            </form>
            
            <div className="mt-6 text-center">
              <Button
                variant="outline"
                className="w-full"
                onClick={() => setIsRegistering(true)}
              >
                <UserPlus className="w-4 h-4 mr-2" />
                Create New Account
              </Button>
            </div>
            <div className="mt-4 text-center space-y-2">
              <Button variant="ghost" className="w-full" onClick={async () => {
                // Try quick demo login to help diagnose credentials issues
                const demoEmail = 'patient@nexora.ai'
                const demoPass = 'NexoraPat2024!'
                const res = await signIn(demoEmail, demoPass)
                if (res?.error) {
                  toast({ title: 'Demo login failed', description: res.error.message || JSON.stringify(res.error), variant: 'destructive' })
                  console.warn('Demo login response:', res)
                } else {
                  toast({ title: 'Demo login success', description: 'Logged in as demo patient' })
                  navigate('/dashboard/patient')
                }
              }}>Quick demo login</Button>

              <Button variant="link" className="w-full" onClick={async () => {
                // Create a demo patient account via create-user function (idempotent if exists)
                const demo = { email: 'patient@nexora.ai', password: 'NexoraPat2024!', full_name: 'Demo Patient', role: 'patient' as const }
                try {
                  const { data, error } = await createUser(demo)
                  if (error) {
                    toast({ title: 'Create demo user failed', description: error.message || JSON.stringify(error), variant: 'destructive' })
                    console.error('createUser error', error)
                  } else {
                    toast({ title: 'Demo user created', description: 'Try Quick demo login now' })
                    console.debug('createUser data', data)
                  }
                } catch (err) {
                  toast({ title: 'Create demo user error', description: String(err), variant: 'destructive' })
                }
              }}>Create demo patient account</Button>
            </div>
            
            <div className="mt-4 text-center text-sm text-muted-foreground">
              <p>Need help? Contact your healthcare provider</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default PatientLogin;