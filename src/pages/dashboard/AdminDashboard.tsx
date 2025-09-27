import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Shield, 
  Users, 
  Stethoscope, 
  Heart, 
  UserPlus, 
  Activity,
  TrendingUp,
  Bell,
  Settings
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const AdminDashboard = () => {
  const { toast } = useToast();

  const handleCreateDoctor = () => {
    toast({
      title: "Supabase Integration Required",
      description: "Connect to Supabase to enable user management features.",
      variant: "destructive",
    });
  };

  const handleCreatePatient = () => {
    toast({
      title: "Supabase Integration Required", 
      description: "Connect to Supabase to enable user management features.",
      variant: "destructive",
    });
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-10 h-10 gradient-admin rounded-lg flex items-center justify-center">
                <Shield className="w-6 h-6 text-admin-foreground" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">Admin Dashboard</h1>
                <p className="text-sm text-muted-foreground">System Administration Portal</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <Button variant="outline" size="icon">
                <Bell className="w-4 h-4" />
              </Button>
              <Button variant="outline" size="icon">
                <Settings className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* System Overview */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <Card className="card-elevated">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium">Total Doctors</CardTitle>
                <Stethoscope className="w-4 h-4 text-doctor" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">24</div>
              <p className="text-xs text-muted-foreground">
                <span className="text-success">+2</span> from last month
              </p>
            </CardContent>
          </Card>

          <Card className="card-elevated">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium">Total Patients</CardTitle>
                <Heart className="w-4 h-4 text-patient" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">1,245</div>
              <p className="text-xs text-muted-foreground">
                <span className="text-success">+156</span> from last month
              </p>
            </CardContent>
          </Card>

          <Card className="card-elevated">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium">Analyses Today</CardTitle>
                <Activity className="w-4 h-4 text-primary" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">89</div>
              <p className="text-xs text-muted-foreground">
                <span className="text-success">+12%</span> from yesterday
              </p>
            </CardContent>
          </Card>

          <Card className="card-elevated">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium">System Health</CardTitle>
                <TrendingUp className="w-4 h-4 text-success" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-success">99.9%</div>
              <p className="text-xs text-muted-foreground">Uptime</p>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          <Card className="card-elevated">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <UserPlus className="w-5 h-5 text-doctor" />
                <span>Create Doctor Account</span>
              </CardTitle>
              <CardDescription>
                Add new healthcare professionals to the system
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="doctor" onClick={handleCreateDoctor} className="w-full">
                <Stethoscope className="w-4 h-4 mr-2" />
                Create Doctor Account
              </Button>
            </CardContent>
          </Card>

          <Card className="card-elevated">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <UserPlus className="w-5 h-5 text-patient" />
                <span>Create Patient Account</span>
              </CardTitle>
              <CardDescription>
                Register new patients in the system
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="patient" onClick={handleCreatePatient} className="w-full">
                <Heart className="w-4 h-4 mr-2" />
                Create Patient Account
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Management Sections */}
        <div className="grid md:grid-cols-2 gap-6">
          <Card className="card-elevated">
            <CardHeader>
              <CardTitle>Recent Doctors</CardTitle>
              <CardDescription>Newly registered healthcare professionals</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 gradient-doctor rounded-full flex items-center justify-center">
                      <Stethoscope className="w-4 h-4 text-doctor-foreground" />
                    </div>
                    <div>
                      <p className="font-medium">Dr. Sarah Johnson</p>
                      <p className="text-sm text-muted-foreground">Cardiology</p>
                    </div>
                  </div>
                  <Badge variant="secondary">Active</Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="card-elevated">
            <CardHeader>
              <CardTitle>System Alerts</CardTitle>
              <CardDescription>Important system notifications</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center space-x-3 p-3 border border-warning/20 bg-warning/5 rounded-lg">
                <Bell className="w-4 h-4 text-warning" />
                <div className="flex-1">
                  <p className="font-medium text-warning">High Volume Alert</p>
                  <p className="text-sm text-muted-foreground">89 analyses processed today</p>
                </div>
              </div>
              
              <div className="flex items-center space-x-3 p-3 border border-success/20 bg-success/5 rounded-lg">
                <Activity className="w-4 h-4 text-success" />
                <div className="flex-1">
                  <p className="font-medium text-success">System Update</p>
                  <p className="text-sm text-muted-foreground">AI model updated successfully</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;