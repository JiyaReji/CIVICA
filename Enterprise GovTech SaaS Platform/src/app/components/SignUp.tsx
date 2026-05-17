import { useState, FormEvent } from "react";
import { motion } from "motion/react";
import {
  User, Mail, Phone, MapPin, Lock, Shield, Eye, EyeOff,
  Check, AlertCircle, UserCheck, ArrowLeft, Loader2
} from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";

import { useAuth } from "../../context/AuthContext";

interface SignUpProps {
  onBackToMain?: () => void;
  onNavigateToLogin?: () => void;
  onSignupSuccess?: () => void;
}

export function SignUp({ onBackToMain, onNavigateToLogin, onSignupSuccess }: SignUpProps) {
  const { signup, isLoading, error, clearError } = useAuth();

  // Form State
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [anonymousMode, setAnonymousMode] = useState(false);
  const [displayName, setDisplayName] = useState(true);

  const [localError, setLocalError] = useState<string | null>(null);

  const getPasswordStrength = (pass: string) => {
    if (pass.length === 0) return { strength: 0, label: "", color: "" };
    if (pass.length < 6) return { strength: 25, label: "Weak", color: "bg-red-500" };
    if (pass.length < 10) return { strength: 50, label: "Fair", color: "bg-yellow-500" };
    if (pass.length < 14) return { strength: 75, label: "Good", color: "bg-blue-500" };
    return { strength: 100, label: "Strong", color: "bg-green-500" };
  };

  const passwordStrength = getPasswordStrength(password);



  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    clearError();
    setLocalError(null);

    if (password !== confirmPassword) {
      setLocalError("Passwords do not match");
      return;
    }
    if (password.length < 6) {
      setLocalError("Password must be at least 6 characters");
      return;
    }


    // Generate username from email (before @)
    const username = email.split("@")[0].replace(/[^a-zA-Z0-9]/g, "_");

    const success = await signup({
      username,
      email,
      password,
      full_name: fullName || undefined,
      phone_number: phone || undefined,
      city: city || undefined,

      privacy_anonymous: anonymousMode,
      privacy_show_name: displayName,
      is_2fa_enabled: false // Backend support added but UI for setup not in this form
    });

    if (success && onSignupSuccess) {
      onSignupSuccess();
    }
  };

  const displayError = localError || error;

  return (
    <section className="relative min-h-screen py-24 overflow-hidden">
      {/* Animated Blockchain Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#0A1628] via-[#1E3A5F] to-[#4C1D95]" />

      {/* Animated Blockchain Nodes */}
      <div className="absolute inset-0 overflow-hidden">
        {[...Array(20)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-2 h-2 bg-blue-400/30 rounded-full"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
            }}
            animate={{
              scale: [1, 1.5, 1],
              opacity: [0.3, 0.6, 0.3],
            }}
            transition={{
              duration: 3 + Math.random() * 2,
              repeat: Infinity,
              delay: Math.random() * 2,
            }}
          />
        ))}
      </div>

      <div className="relative z-10 w-full max-w-5xl mx-auto px-6">
        {/* Back Button */}
        {onBackToMain && (
          <motion.button
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
            onClick={onBackToMain}
            className="flex items-center gap-2 text-blue-200 hover:text-blue-100 transition-colors mb-6 group"
          >
            <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
            <span>Back to Home</span>
          </motion.button>
        )}

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-8"
        >
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/30">
              <Shield className="w-9 h-9 text-white" />
            </div>
          </div>
          <h1 className="text-5xl font-bold mb-3">
            <span className="bg-gradient-to-r from-blue-200 via-indigo-200 to-purple-200 bg-clip-text text-transparent">
              CIVICA
            </span>
          </h1>
          <p className="text-lg text-blue-200/80 max-w-2xl mx-auto">
            AI-POWERED TRUSTWORTHY CIVIC ENGAGEMENT WITH BLOCKCHAIN TRANSPARENCY
          </p>
        </motion.div>

        {/* Main Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="relative"
        >
          <div className="absolute inset-0 bg-gradient-to-r from-blue-500/20 to-indigo-500/20 blur-3xl" />

          <div className="relative bg-white/5 backdrop-blur-xl rounded-3xl border border-white/10 shadow-2xl overflow-hidden">
            <div className="p-8 md:p-12">
              <h2 className="text-3xl font-bold text-blue-100 mb-8">Create Secure Account</h2>

              {/* Error Message */}
              {displayError && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-6 p-4 bg-red-500/20 border border-red-500/50 rounded-xl flex items-center gap-3"
                >
                  <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
                  <span className="text-red-200 text-sm">{displayError}</span>
                </motion.div>
              )}

              <form className="space-y-8" onSubmit={handleSubmit}>
                {/* Section 1: Basic Information */}
                <div className="space-y-6">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
                      <User className="w-5 h-5 text-white" />
                    </div>
                    <h3 className="text-xl font-bold text-blue-100">Basic Information</h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="fullName" className="text-blue-200">Full Name</Label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-blue-400" />
                        <Input
                          id="fullName"
                          placeholder="Enter your full name"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          className="pl-11 bg-white/5 border-white/10 text-blue-100 placeholder:text-blue-200/50 focus:border-blue-500/50"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="email" className="text-blue-200">Email Address</Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-blue-400" />
                        <Input
                          id="email"
                          type="email"
                          placeholder="your.email@example.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          required
                          className="pl-11 bg-white/5 border-white/10 text-blue-100 placeholder:text-blue-200/50 focus:border-blue-500/50"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="phone" className="text-blue-200">Phone Number</Label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-blue-400" />
                        <Input
                          id="phone"
                          placeholder="+1 (555) 000-0000"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          className="pl-11 bg-white/5 border-white/10 text-blue-100 placeholder:text-blue-200/50 focus:border-blue-500/50"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="city" className="text-blue-200">City / Location</Label>
                      <div className="relative">
                        <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-blue-400" />
                        <Input
                          id="city"
                          placeholder="Your city"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          className="pl-11 bg-white/5 border-white/10 text-blue-100 placeholder:text-blue-200/50 focus:border-blue-500/50"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="password" className="text-blue-200">Password</Label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-blue-400" />
                        <Input
                          id="password"
                          type={showPassword ? "text" : "password"}
                          placeholder="Create strong password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          required
                          className="pl-11 pr-11 bg-white/5 border-white/10 text-blue-100 placeholder:text-blue-200/50 focus:border-blue-500/50"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-blue-400 hover:text-blue-300"
                        >
                          {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="confirmPassword" className="text-blue-200">Confirm Password</Label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-blue-400" />
                        <Input
                          id="confirmPassword"
                          type={showConfirmPassword ? "text" : "password"}
                          placeholder="Confirm your password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          required
                          className="pl-11 pr-11 bg-white/5 border-white/10 text-blue-100 placeholder:text-blue-200/50 focus:border-blue-500/50"
                        />
                      </div>
                    </div>
                  </div>
                </div>


                {/* Divider */}
                <div className="h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />

                {/* Section 3: Privacy Preferences */}
                <div className="space-y-6">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-green-500 to-teal-500 flex items-center justify-center">
                      <UserCheck className="w-5 h-5 text-white" />
                    </div>
                    <h3 className="text-xl font-bold text-blue-100">Privacy Preferences</h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Anonymous Mode Toggle */}
                    <div
                      className={`p-4 rounded-xl border transition-all cursor-pointer ${anonymousMode
                        ? "bg-blue-600/20 border-blue-500/50"
                        : "bg-white/5 border-white/10 hover:bg-white/10"
                        }`}
                      onClick={() => setAnonymousMode(!anonymousMode)}
                    >
                      <div className="flex items-center gap-3 mb-2">
                        <div className={`w-5 h-5 rounded border flex items-center justify-center ${anonymousMode ? "bg-blue-500 border-blue-500" : "border-white/30"
                          }`}>
                          {anonymousMode && <Check className="w-3 h-3 text-white" />}
                        </div>
                        <span className="font-medium text-blue-100">Anonymous Mode</span>
                      </div>
                      <p className="text-sm text-blue-200/60 pl-8">
                        Hide my identity from public reports. Only authorities can see my details.
                      </p>
                    </div>

                    {/* Show Name Toggle */}
                    <div
                      className={`p-4 rounded-xl border transition-all cursor-pointer ${displayName
                        ? "bg-blue-600/20 border-blue-500/50"
                        : "bg-white/5 border-white/10 hover:bg-white/10"
                        }`}
                      onClick={() => setDisplayName(!displayName)}
                    >
                      <div className="flex items-center gap-3 mb-2">
                        <div className={`w-5 h-5 rounded border flex items-center justify-center ${displayName ? "bg-blue-500 border-blue-500" : "border-white/30"
                          }`}>
                          {displayName && <Check className="w-3 h-3 text-white" />}
                        </div>
                        <span className="font-medium text-blue-100">Public Profile</span>
                      </div>
                      <p className="text-sm text-blue-200/60 pl-8">
                        Allow other citizens to see my name on my contributions.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Blockchain Trust Indicator */}
                <div className="bg-gradient-to-r from-blue-900/40 to-indigo-900/40 border border-blue-500/30 rounded-xl p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Shield className="w-8 h-8 text-blue-400" />
                    <div>
                      <div className="font-bold text-blue-100">Blockchain Identity Ledger</div>
                      <div className="text-sm text-blue-200/70">Your verification status will be immutably recorded.</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-green-400">ACTIVE</span>
                    <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                  </div>
                </div>

                {/* Submit Buttons */}
                <div className="pt-6">
                  <Button
                    type="submit"
                    size="lg"
                    disabled={isLoading}
                    className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white py-6 text-lg shadow-lg shadow-blue-500/30 disabled:opacity-50"
                  >
                    {isLoading ? (
                      <span className="flex items-center gap-2">
                        <Loader2 className="w-5 h-5 animate-spin" />
                        Creating Secure Account...
                      </span>
                    ) : (
                      "Create Account"
                    )}
                  </Button>

                  <div className="text-center mt-4">
                    <button
                      type="button"
                      className="text-blue-200 hover:text-blue-100 transition-colors"
                      onClick={onNavigateToLogin}
                    >
                      Already have an account? <span className="font-semibold text-blue-400">Sign In</span>
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}