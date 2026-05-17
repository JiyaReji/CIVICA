import { motion } from "motion/react";
import { Home, BarChart3, Map, User, Shield, LogIn, UserPlus, LogOut, Sun, Moon, AlertCircle } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "./ui/button";

interface NavigationProps {
  activeSection: string;
  onSectionChange: (section: string) => void;
  onNavigateToAuth?: (page: "login" | "signup") => void;
  user?: { username: string } | null;
  onLogout?: () => void;
}

export function Navigation({ activeSection, onSectionChange, onNavigateToAuth, user, onLogout }: NavigationProps) {
  const { theme, setTheme } = useTheme();
  const isDark = theme === "dark" || theme === "system";
  const navItems = [
    { id: "home", name: "Home", icon: Home },
    { id: "dashboard", name: "Analytics", icon: BarChart3 },
    { id: "report", name: "Report", icon: AlertCircle },
    { id: "map", name: "Map", icon: Map },
    { id: "profile", name: "Profile", icon: User }
  ];

  return (
    <motion.nav
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className="fixed top-0 left-0 right-0 z-50 bg-[#0A1628]/80 backdrop-blur-xl border-b border-white/10"
    >
      <div className="w-full max-w-7xl mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <motion.div
            whileHover={{ scale: 1.05 }}
            className="flex items-center gap-3 cursor-pointer"
            onClick={() => onSectionChange("home")}
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-blue-500/30">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="text-xl font-bold bg-gradient-to-r from-blue-200 to-indigo-200 bg-clip-text text-transparent">
                CIVICA
              </div>
              <div className="text-xs text-blue-200/60">Smart City Platform</div>
            </div>
          </motion.div>

          {/* Navigation Items */}
          <div className="hidden md:flex items-center gap-2">
            {navItems.map((item) => (
              <motion.button
                key={item.id}
                onClick={() => onSectionChange(item.id)}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.95 }}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${activeSection === item.id
                  ? "bg-blue-600 text-white shadow-lg shadow-blue-500/30"
                  : "text-blue-200 hover:bg-white/10"
                  }`}
              >
                <item.icon className="w-4 h-4" />
                <span className="font-medium">{item.name}</span>
              </motion.button>
            ))}
          </div>

          {/* Auth Section + Theme Toggle */}
          <div className="hidden md:flex items-center gap-3">
            <button
              type="button"
              onClick={() => setTheme(isDark ? "light" : "dark")}
              className="p-2 rounded-lg bg-white/5 border border-white/10 text-blue-100 hover:bg-white/10 transition-colors"
              aria-label="Toggle theme"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            {user ? (
              // Logged in state
              <>
                <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/5 border border-white/10">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center">
                    <User className="w-4 h-4 text-white" />
                  </div>
                  <span className="text-blue-100 font-medium">{user.username}</span>
                </div>
                <Button
                  onClick={onLogout}
                  variant="outline"
                  className="border-2 border-red-300/50 bg-red-500/20 text-red-200 hover:bg-red-500/30 hover:border-red-200 shadow-lg"
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Logout
                </Button>
              </>
            ) : (
              // Logged out state
              <>
                <Button
                  onClick={() => onNavigateToAuth?.("login")}
                  variant="outline"
                  className="border-2 border-blue-300 bg-blue-500/20 text-white hover:bg-blue-500/30 hover:border-blue-200 shadow-lg"
                >
                  <LogIn className="w-4 h-4 mr-2" />
                  Login
                </Button>
                <Button
                  onClick={() => onNavigateToAuth?.("signup")}
                  className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-lg shadow-blue-500/30"
                >
                  <UserPlus className="w-4 h-4 mr-2" />
                  Sign Up
                </Button>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button className="md:hidden p-2 text-blue-200 hover:bg-white/10 rounded-lg">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>
      </div>
    </motion.nav>
  );
}