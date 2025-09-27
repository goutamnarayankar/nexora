import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Stethoscope, 
  Users, 
  Heart, 
  UserPlus, 
  Activity,
  Bell,
  Settings,
  AlertTriangle,
  CheckCircle,
  Clock,
  FileText
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const DoctorDashboard = () => {
  const { toast } = useToast();

  const handleCreatePatient = () => {
    toast({
      title: "Supabase Integration Required",
      description: "Connect to Supabase to enable patient management features.",
      variant: "destructive",
    });
  };

  const handleViewReports = () => {
    toast({
      title: "Supabase Integration Required",
      description: "Connect to Supabase to enable report viewing features.",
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
              <div className="w-10 h-10 gradient-doctor rounded-lg flex items-center justify-center">
                <Stethoscope className="w-6 h-6 text-doctor-foreground" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">Doctor Dashboard</h1>
                <p className="text-sm text-muted-foreground">Dr. Sarah Johnson - Cardiology</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <Button variant="outline" size="icon" className="relative">
                <Bell className="w-4 h-4" />
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-destructive rounded-full text-xs"></span>
              </Button>
              <Button variant="outline" size="icon">
                <Settings className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* Patient Overview */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <Card className="card-elevated">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium">My Patients</CardTitle>
                <Heart className="w-4 h-4 text-patient" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">64</div>
              <p className="text-xs text-muted-foreground">
                <span className="text-success">+3</span> new this week
              </p>
            </CardContent>
          </Card>

          <Card className="card-elevated">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium">Pending Reviews</CardTitle>
                <Clock className="w-4 h-4 text-warning" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">7</div>
              <p className="text-xs text-muted-foreground">
                Requires your attention
              </p>
            </CardContent>
          </Card>

          <Card className="card-elevated">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium">High Risk Cases</CardTitle>
                <AlertTriangle className="w-4 h-4 text-destructive" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">3</div>
              <p className="text-xs text-muted-foreground">
                Immediate attention needed
              </p>
            </CardContent>
          </Card>

          <Card className="card-elevated">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-medium">Completed Today</CardTitle>
                <CheckCircle className="w-4 h-4 text-success" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">12</div>
              <p className="text-xs text-muted-foreground">
                Cases reviewed
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="grid md:grid-cols-2 gap-6 mb-8">
          <Card className="card-elevated">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <UserPlus className="w-5 h-5 text-patient" />
                <span>Add New Patient</span>
              </CardTitle>
              <CardDescription>
                Register a new patient to your practice
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="patient" onClick={handleCreatePatient} className="w-full">
                <Heart className="w-4 h-4 mr-2" />
                Add Patient
              </Button>
            </CardContent>
          </Card>

          <Card className="card-elevated">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <FileText className="w-5 h-5 text-primary" />
                <span>View Reports</span>
              </CardTitle>
              <CardDescription>
                Access patient analysis reports and history
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="default" onClick={handleViewReports} className="w-full">
                <FileText className="w-4 h-4 mr-2" />
                View All Reports
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Notifications and Patient List */}
        <div className="grid md:grid-cols-2 gap-6">
          <Card className="card-elevated">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Bell className="w-5 h-5 text-destructive" />
                <span>Risk Notifications</span>
              </CardTitle>
              <CardDescription>High-risk cases requiring immediate attention</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center justify-between p-3 border border-destructive/20 bg-destructive/5 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <AlertTriangle className="w-4 h-4 text-destructive" />
                    <div>
                      <p className="font-medium">Patient #P{i.toString().padStart(3, '0')}</p>
                      <p className="text-sm text-muted-foreground">High adhesion risk detected</p>
                    </div>
                  </div>
                  <Badge variant="destructive">Urgent</Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="card-elevated">
            <CardHeader>
              <CardTitle>Recent Patients</CardTitle>
              <CardDescription>Recently assigned or active patients</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 gradient-patient rounded-full flex items-center justify-center">
                      <Heart className="w-4 h-4 text-patient-foreground" />
                    </div>
                    <div>
                      <p className="font-medium">John Smith</p>
                      <p className="text-sm text-muted-foreground">Last scan: 2 days ago</p>
                    </div>
                  </div>
                  <Badge variant="secondary">Active</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default DoctorDashboard;