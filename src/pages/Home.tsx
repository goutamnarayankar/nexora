import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Stethoscope, Users, Shield, Brain, Activity, Heart } from "lucide-react";
import { Link } from "react-router-dom";

const Home = () => {
  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <section className="relative py-20 medical-grid overflow-hidden">
        <div className="container mx-auto px-4 text-center">
          <motion.div 
            className="max-w-4xl mx-auto"
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2, duration: 0.6 }}
            >
              <Badge variant="secondary" className="mb-6 animate-pulse">
                <Activity className="w-4 h-4 mr-2" />
                AI-Powered Medical Diagnosis
              </Badge>
            </motion.div>
            
            <motion.h1 
              className="text-6xl font-bold mb-6 bg-gradient-to-r from-primary to-doctor bg-clip-text text-transparent"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.8 }}
            >
              NEXORA
            </motion.h1>
            
            <motion.h2 
              className="text-3xl font-semibold mb-4 text-foreground"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6, duration: 0.8 }}
            >
              AI Medical Adhesion Detection
            </motion.h2>
            
            <motion.p 
              className="text-xl text-muted-foreground mb-8 leading-relaxed"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8, duration: 0.8 }}
            >
              Advanced AI-powered platform for detecting surgical adhesions in laparoscopic imaging.
              Revolutionizing medical diagnosis with deep learning technology.
            </motion.p>
            
            <motion.div 
              className="flex flex-col sm:flex-row gap-4 justify-center"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.0, duration: 0.8 }}
            >
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Button size="xl" variant="medical" asChild className="hover-glow">
                  <Link to="/auth/login/admin">
                    <Shield className="w-5 h-5" />
                    Admin Portal
                  </Link>
                </Button>
              </motion.div>
              
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Button size="xl" variant="doctor" asChild className="hover-glow">
                  <Link to="/auth/login/doctor">
                    <Stethoscope className="w-5 h-5" />
                    Doctor Portal
                  </Link>
                </Button>
              </motion.div>
              
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Button size="xl" variant="patient" asChild className="hover-glow">
                  <Link to="/auth/login/patient">
                    <Heart className="w-5 h-5" />
                    Patient Portal
                  </Link>
                </Button>
              </motion.div>
            </motion.div>
            {/* Workflow pages are available from the Patient Dashboard after login */}
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold mb-4">Advanced Medical Technology</h2>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Our platform combines cutting-edge AI with intuitive user experience to revolutionize adhesion detection.
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            <Card className="card-elevated transition-smooth hover:card-glow">
              <CardHeader>
                <Brain className="w-12 h-12 text-primary mb-4" />
                <CardTitle>AI-Powered Analysis</CardTitle>
                <CardDescription>
                  Advanced CNN models trained on thousands of laparoscopic images for accurate adhesion detection.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li>• Real-time image analysis</li>
                  <li>• High accuracy detection</li>
                  <li>• Confidence scoring</li>
                  <li>• Instant results</li>
                </ul>
              </CardContent>
            </Card>
            
            <Card className="card-elevated transition-smooth hover:card-glow">
              <CardHeader>
                <Users className="w-12 h-12 text-doctor mb-4" />
                <CardTitle>Role-Based Access</CardTitle>
                <CardDescription>
                  Secure, role-based system designed for healthcare professionals and patients.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li>• Admin management</li>
                  <li>• Doctor workflows</li>
                  <li>• Patient self-service</li>
                  <li>• Secure authentication</li>
                </ul>
              </CardContent>
            </Card>
            
            <Card className="card-elevated transition-smooth hover:card-glow">
              <CardHeader>
                <Activity className="w-12 h-12 text-warning mb-4" />
                <CardTitle>Smart Notifications</CardTitle>
                <CardDescription>
                  Intelligent alert system that notifies healthcare providers of high-risk cases.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li>• Real-time alerts</li>
                  <li>• Risk assessment</li>
                  <li>• Automated reporting</li>
                  <li>• Dashboard integration</li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gradient-to-r from-primary/10 to-doctor/10">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold mb-4">Ready to Transform Medical Diagnosis?</h2>
          <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto">
            Join healthcare professionals worldwide who trust our AI-powered adhesion detection system.
          </p>
          <Button size="xl" variant="medical">
            <Activity className="w-5 h-5" />
            Get Started Today
          </Button>
        </div>
      </section>
    </div>
  );
};

export default Home;