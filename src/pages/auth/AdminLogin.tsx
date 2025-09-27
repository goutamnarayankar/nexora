import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Shield, ArrowLeft } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { createUser } from '@/lib/supabase'

const AdminLogin = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const { signIn, profile } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (profile && profile.role === 'admin') {
      navigate('/dashboard/admin');
    }
  }, [profile, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      const res = await signIn(email, password)
      const error = res?.error
      if (error) {
        toast({ title: 'Login Failed', description: error.message || JSON.stringify(error), variant: 'destructive' })
        console.error('Admin login error:', res)
      } else {
        toast({ title: 'Login Successful', description: 'Welcome to NEXORA Admin Portal' })
        navigate('/dashboard/admin')
      }
    } catch (error) {
      toast({
        title: "Login Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      });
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
            <div className="w-16 h-16 gradient-admin rounded-full flex items-center justify-center mx-auto mb-4">
              <Shield className="w-8 h-8 text-admin-foreground" />
            </div>
            <CardTitle className="text-2xl font-bold">Admin Portal</CardTitle>
            <CardDescription>
              Access the administrative dashboard to manage the entire system
            </CardDescription>
          </CardHeader>
          
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="admin@hospital.com"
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
                variant="admin" 
                className="w-full" 
                size="lg"
                disabled={isLoading}
              >
                {isLoading ? "Signing In..." : "Sign In as Admin"}
              </Button>
            </form>
            
            <div className="mt-6 text-center text-sm text-muted-foreground">
              <p>Need help? Contact system administrator</p>
            </div>
            <div className="mt-4 text-center space-y-2">
              <Button variant="ghost" className="w-full" onClick={async () => {
                const demoEmail = 'admin@nexora.ai'
                const demoPass = 'NexoraAdmin2024!'
                const res = await signIn(demoEmail, demoPass)
                if (res?.error) {
                  toast({ title: 'Demo login failed', description: res.error.message || JSON.stringify(res.error), variant: 'destructive' })
                  console.warn('Demo admin login response:', res)
                } else {
                  toast({ title: 'Demo login success', description: 'Logged in as demo admin' })
                  navigate('/dashboard/admin')
                }
              }}>Quick demo login</Button>

              <Button variant="link" className="w-full" onClick={async () => {
                const demo = { email: 'admin@nexora.ai', password: 'NexoraAdmin2024!', full_name: 'Demo Admin', role: 'admin' as const }
                try {
                  const { data, error } = await createUser(demo)
                  if (error) {
                    toast({ title: 'Create demo admin failed', description: error.message || JSON.stringify(error), variant: 'destructive' })
                  } else {
                    toast({ title: 'Demo admin created', description: 'Try Quick demo login now' })
                  }
                } catch (err) {
                  toast({ title: 'Create demo admin error', description: String(err), variant: 'destructive' })
                }
              }}>Create demo admin account</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AdminLogin;