import { useState } from "react";
import { AuthProvider, useAuth } from "../context/AuthContext";
import { Navigation } from "./components/Navigation";
import { HeroSection } from "./components/HeroSection";
import { HowItWorks } from "./components/HowItWorks";
import { Dashboard } from "./components/Dashboard";
import { AdvancedMap } from "./components/AdvancedMap";
import { ReportIssue } from "./components/ReportIssue";
import { TrustSection } from "./components/TrustSection";
import { Footer } from "./components/Footer";
import { SignUp } from "./components/SignUp";
import { Login } from "./components/Login";
import { Profile } from "./components/Profile";
import { AppThemeProvider } from "./AppThemeProvider";

function AppContent() {
  const { user, isAuthenticated, logout } = useAuth();
  const [activeSection, setActiveSection] = useState("home");
  const [currentPage, setCurrentPage] = useState<"main" | "login" | "signup">("main");

  const scrollToSection = (sectionId: string) => {
    setActiveSection(sectionId);

    if (sectionId === "profile") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleNavigateToAuth = (page: "login" | "signup") => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleBackToMain = () => {
    setCurrentPage("main");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleLoginSuccess = () => {
    setCurrentPage("main");
    // After login, scroll to dashboard
    setTimeout(() => scrollToSection("dashboard"), 300);
  };

  const handleSignupSuccess = () => {
    setCurrentPage("main");
    // After signup, scroll to dashboard
    setTimeout(() => scrollToSection("dashboard"), 300);
  };

  // Login page
  if (currentPage === "login") {
    return (
      <Login
        onBackToMain={handleBackToMain}
        onNavigateToSignup={() => {
          setCurrentPage("signup");
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        onLoginSuccess={handleLoginSuccess}
      />
    );
  }

  // Signup page
  if (currentPage === "signup") {
    return (
      <SignUp
        onBackToMain={handleBackToMain}
        onNavigateToLogin={() => {
          setCurrentPage("login");
          window.scrollTo({ top: 0, behavior: "smooth" });
        }}
        onSignupSuccess={handleSignupSuccess}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#0A1628]">
      {/* Navigation — passes auth state */}
      <Navigation
        activeSection={activeSection}
        onSectionChange={scrollToSection}
        onNavigateToAuth={handleNavigateToAuth}
        user={user}
        onLogout={logout}
      />

      <main className="pt-20">
        {/* Home Section */}
        {activeSection === 'home' && (
          <div id="home">
            <HeroSection
              onNavigateToReport={() => scrollToSection("report")}
              onNavigateToMap={() => scrollToSection("map")}
            />
            <HowItWorks />
            <TrustSection />
          </div>
        )}

        {/* If active section is home, these are still rendered but scrolled to? 
            Original App.tsx had them all rendered in a stack. 
            I should keep the stack logic unless I want pages. 
            The previous code rendered them all. I will keep that. 
        */}

        {/* Dashboard Section */}
        <div id="dashboard">
          <Dashboard />
        </div>

        {/* Map Section */}
        <div id="map">
          <AdvancedMap />
        </div>

        {/* Report Issue Section */}
        <div id="report">
          <ReportIssue />
        </div>

        {/* Profile Section */}
        {activeSection === "profile" && (isAuthenticated ? (
          <div id="profile" className="min-h-screen pt-20">
            <Profile />
          </div>
        ) : (
          <div id="profile" className="min-h-screen flex items-center justify-center pt-20 text-center">
            <div className="bg-white/5 p-8 rounded-2xl border border-white/10">
              <h2 className="text-4xl font-bold text-blue-100 mb-4">Please Sign In</h2>
              <p className="text-blue-200/70 mb-6">You need to be logged in to view your profile.</p>
              <button onClick={() => handleNavigateToAuth("login")} className="px-6 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-white font-medium transition-colors">
                Go to Login
              </button>
            </div>
          </div>
        ))}
      </main>

      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppThemeProvider>
        <AppContent />
      </AppThemeProvider>
    </AuthProvider>
  );
}