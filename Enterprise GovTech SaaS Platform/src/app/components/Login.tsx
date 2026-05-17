import { useState, FormEvent } from "react";
import { motion } from "motion/react";
import { Mail, Lock, Eye, EyeOff, Shield, CheckCircle2, AlertCircle, User, ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { useAuth } from "../../context/AuthContext";

interface LoginProps {
  onBackToMain?: () => void;
  onNavigateToSignup?: () => void;
  onLoginSuccess?: () => void;
}

export function Login({ onBackToMain, onNavigateToSignup, onLoginSuccess }: LoginProps) {
  const { login, isLoading, error, clearError } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loginType, setLoginType] = useState<"citizen" | "authority" | "admin">("citizen");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    clearError();
    const success = await login(email, password);
    if (success && onLoginSuccess) {
      onLoginSuccess();
    }
  };

  return (
    <section className="relative min-h-screen flex items-center justify-center py-24 overflow-hidden">
      {/* Animated Blockchain Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#0A1628] via-[#1E3A5F] to-[#4C1D95]" />

      {/* Animated Blockchain Nodes */}
      <div className="absolute inset-0 overflow-hidden">
        {[...Array(15)].map((_, i) => (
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
        <svg className="absolute inset-0 w-full h-full opacity-10">
          {[...Array(8)].map((_, i) => (
            <motion.line
              key={i}
              x1={`${Math.random() * 100}%`}
              y1={`${Math.random() * 100}%`}
              x2={`${Math.random() * 100}%`}
              y2={`${Math.random() * 100}%`}
              stroke="rgba(59, 130, 246, 0.3)"
              strokeWidth="1"
              animate={{
                opacity: [0.1, 0.3, 0.1],
              }}
              transition={{
                duration: 4,
                repeat: Infinity,
                delay: i * 0.5,
              }}
            />
          ))}
        </svg>
      </div>

      <div className="relative z-10 w-full max-w-lg mx-auto px-6">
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
          <p className="text-lg text-blue-200/80 mb-4">
            AI-POWERED TRUSTWORTHY CIVIC ENGAGEMENT
          </p>
          <h2 className="text-2xl font-bold text-blue-100">Welcome Back</h2>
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
            <div className="p-8">
              {/* Login Type Selection */}
              <div className="mb-8">
                <Label className="text-blue-200 mb-3 block">Login as</Label>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { id: "citizen", label: "Citizen", icon: User },
                    { id: "authority", label: "Authority", icon: Shield },
                    { id: "admin", label: "Admin", icon: CheckCircle2 }
                  ].map((type) => (
                    <button
                      key={type.id}
                      type="button"
                      onClick={() => setLoginType(type.id as any)}
                      className={`flex flex-col items-center gap-2 p-4 rounded-xl transition-all ${loginType === type.id
                          ? "bg-blue-600 text-white shadow-lg shadow-blue-500/30"
                          : "bg-white/5 text-blue-200 hover:bg-white/10 border border-white/10"
                        }`}
                    >
                      <type.icon className="w-5 h-5" />
                      <span className="text-sm font-medium">{type.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Error Message */}
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-6 p-4 bg-red-500/20 border border-red-500/50 rounded-xl flex items-center gap-3"
                >
                  <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
                  <span className="text-red-200 text-sm">{error}</span>
                </motion.div>
              )}

              <form className="space-y-6" onSubmit={handleSubmit}>
                {/* Email */}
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

                {/* Password */}
                <div className="space-y-2">
                  <Label htmlFor="password" className="text-blue-200">Password</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-blue-400" />
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your password"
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

                {/* Remember Me & Forgot Password */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setRememberMe(!rememberMe)}
                      className={`w-5 h-5 rounded-md border-2 flex items-center justify-center transition-colors ${rememberMe ? "bg-blue-600 border-blue-600" : "border-white/30"
                        }`}
                    >
                      {rememberMe && <CheckCircle2 className="w-4 h-4 text-white" />}
                    </button>
                    <Label className="text-blue-200 cursor-pointer" onClick={() => setRememberMe(!rememberMe)}>
                      Remember Me
                    </Label>
                  </div>
                  <button
                    type="button"
                    className="text-blue-400 hover:text-blue-300 text-sm font-medium transition-colors"
                  >
                    Forgot Password?
                  </button>
                </div>

                {/* Submit Button */}
                <Button
                  type="submit"
                  size="lg"
                  disabled={isLoading}
                  className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white py-6 text-lg shadow-lg shadow-blue-500/30 disabled:opacity-50"
                >
                  {isLoading ? (
                    <span className="flex items-center gap-2">
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Signing In...
                    </span>
                  ) : (
                    "Sign In Securely"
                  )}
                </Button>

                {/* Sign Up Link */}
                <div className="text-center">
                  <button
                    type="button"
                    className="text-blue-200 hover:text-blue-100 transition-colors"
                    onClick={onNavigateToSignup}
                  >
                    Don't have an account? <span className="font-semibold text-blue-400">Create Account</span>
                  </button>
                </div>
              </form>

              {/* Security Badge */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.8 }}
                className="mt-8 pt-6 border-t border-white/10"
              >
                <div className="flex items-center justify-center gap-3 px-6 py-3 rounded-xl bg-gradient-to-r from-green-900/20 to-blue-900/20 border border-green-500/30">
                  <Shield className="w-5 h-5 text-green-400" />
                  <span className="text-sm text-green-100 font-medium">Blockchain Verified Identity</span>
                </div>
              </motion.div>

              {/* Trust Indicators */}
              <div className="flex items-center justify-center gap-6 mt-6">
                <div className="flex items-center gap-2 text-xs text-blue-200/70">
                  <CheckCircle2 className="w-4 h-4 text-green-400" />
                  <span>256-bit Encryption</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-blue-200/70">
                  <CheckCircle2 className="w-4 h-4 text-green-400" />
                  <span>SOC 2 Certified</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-blue-200/70">
                  <CheckCircle2 className="w-4 h-4 text-green-400" />
                  <span>GDPR Compliant</span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Status */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="mt-6 text-center"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10">
            <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            <span className="text-sm text-blue-200/80">
              All Systems Operational • Secure Connection Active
            </span>
          </div>
        </motion.div>
      </div>
    </section>
  );
}