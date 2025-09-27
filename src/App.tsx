import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import Home from "./pages/Home";
import AdminLogin from "./pages/auth/AdminLogin";
import DoctorLogin from "./pages/auth/DoctorLogin";
import PatientLogin from "./pages/auth/PatientLogin";
import AdminDashboard from "./pages/dashboard/AdminDashboard";
import DoctorDashboard from "./pages/dashboard/DoctorDashboard";
import PatientDashboard from "./pages/dashboard/PatientDashboard";
import NotFound from "./pages/NotFound";
import DebugPanel from "./components/DebugPanel";
import PreSurgery from "./pages/PreSurgery";
import DuringSurgery from "./pages/DuringSurgery";
import PostSurgery from "./pages/PostSurgery";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <DebugPanel />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Home />} />
            
            {/* Authentication Routes */}
            <Route path="/auth/login/admin" element={<AdminLogin />} />
            <Route path="/auth/login/doctor" element={<DoctorLogin />} />
            <Route path="/auth/login/patient" element={<PatientLogin />} />
            
            {/* Dashboard Routes */}
            <Route path="/dashboard/admin" element={<AdminDashboard />} />
            <Route path="/dashboard/doctor" element={<DoctorDashboard />} />
            <Route path="/dashboard/patient" element={<PatientDashboard />} />
            {/* Pre/During/Post pages are available inside the Patient Dashboard only */}
            
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
