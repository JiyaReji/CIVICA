import { motion } from "motion/react";
import { Shield, TrendingUp, Database } from "lucide-react";
import { Button } from "./ui/button";

interface HeroSectionProps {
  onNavigateToReport?: () => void;
  onNavigateToMap?: () => void;
}

export function HeroSection({ onNavigateToReport, onNavigateToMap }: HeroSectionProps = {}) {
  return (
    <section className="relative min-h-[90vh] flex items-center overflow-hidden">
      {/* Animated AI Neural Network Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#0A1628] via-[#1E3A5F] to-[#4C1D95] opacity-90" />
      
      {/* Animated Grid Lines */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute inset-0" style={{
          backgroundImage: `linear-gradient(to right, rgba(59, 130, 246, 0.3) 1px, transparent 1px),
                           linear-gradient(to bottom, rgba(59, 130, 246, 0.3) 1px, transparent 1px)`,
          backgroundSize: '80px 80px'
        }} />
      </div>

      {/* Floating Orbs */}
      <motion.div
        className="absolute top-20 right-20 w-96 h-96 bg-blue-500/20 rounded-full blur-3xl"
        animate={{
          scale: [1, 1.2, 1],
          opacity: [0.3, 0.5, 0.3],
        }}
        transition={{
          duration: 8,
          repeat: Infinity,
          ease: "easeInOut"
        }}
      />
      <motion.div
        className="absolute bottom-20 left-20 w-80 h-80 bg-indigo-500/20 rounded-full blur-3xl"
        animate={{
          scale: [1.2, 1, 1.2],
          opacity: [0.5, 0.3, 0.5],
        }}
        transition={{
          duration: 10,
          repeat: Infinity,
          ease: "easeInOut"
        }}
      />

      <div className="relative z-10 w-full max-w-7xl mx-auto px-6 py-20">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          {/* Left Content */}
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
            className="space-y-8"
          >
            {/* Blockchain Verified Badge */}
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-blue-500/20 to-teal-500/20 backdrop-blur-xl border border-blue-500/30"
            >
              <Shield className="w-4 h-4 text-blue-400" />
              <span className="text-sm text-blue-100 font-medium">Blockchain Verified Platform</span>
            </motion.div>

            {/* Main Heading */}
            <div>
              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="text-7xl font-bold tracking-tight mb-4"
              >
                <span className="bg-gradient-to-r from-blue-200 via-indigo-200 to-purple-200 bg-clip-text text-transparent">
                  CIVICA
                </span>
              </motion.h1>
              
              <motion.h2
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="text-xl font-semibold text-blue-100 mb-6 tracking-wide"
              >
                AI-POWERED TRUSTWORTHY CIVIC ENGAGEMENT<br />
                WITH BLOCKCHAIN TRANSPARENCY
              </motion.h2>

              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
                className="text-lg text-blue-100/80 leading-relaxed max-w-xl"
              >
                A next-generation civic intelligence infrastructure combining AI automation and blockchain transparency to build accountable smart cities.
              </motion.p>
            </div>

            {/* CTA Buttons */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="flex flex-wrap gap-4"
            >
              <Button 
                size="lg"
                className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white px-8 py-6 text-lg shadow-lg shadow-blue-500/30 border-0"
                onClick={onNavigateToReport}
              >
                Report an Issue
              </Button>
              <Button 
                size="lg"
                variant="outline"
                className="border-2 border-blue-300 bg-blue-500/20 text-white hover:bg-blue-500/30 hover:border-blue-200 px-8 py-6 text-lg backdrop-blur-sm shadow-lg"
                onClick={onNavigateToMap}
              >
                View Reports
              </Button>
            </motion.div>

            {/* Credibility Metrics */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7 }}
              className="grid grid-cols-3 gap-6 pt-8"
            >
              <div className="space-y-1">
                <div className="text-3xl font-bold text-blue-100">12,000+</div>
                <div className="text-sm text-blue-200/70">Complaints Processed</div>
              </div>
              <div className="space-y-1">
                <div className="text-3xl font-bold text-blue-100">94%</div>
                <div className="text-sm text-blue-200/70">AI Classification Accuracy</div>
              </div>
              <div className="space-y-1">
                <div className="text-3xl font-bold text-blue-100">100%</div>
                <div className="text-sm text-blue-200/70">Immutable Ledger Tracking</div>
              </div>
            </motion.div>
          </motion.div>

          {/* Right Content - Floating Dashboard Preview */}
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="relative hidden lg:block"
          >
            <div className="relative">
              {/* Glow Effect */}
              <div className="absolute inset-0 bg-gradient-to-r from-blue-500/20 to-indigo-500/20 blur-3xl" />
              
              {/* Dashboard Card */}
              <div className="relative bg-white/5 backdrop-blur-xl rounded-3xl p-8 border border-white/10 shadow-2xl">
                <div className="space-y-6">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center">
                      <TrendingUp className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <div className="text-blue-100 font-medium">Live Analytics</div>
                      <div className="text-blue-200/60 text-sm">Real-time monitoring</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    {[
                      { label: "Active Issues", value: "247", change: "+12%" },
                      { label: "Resolved Today", value: "89", change: "+8%" },
                      { label: "AI Confidence", value: "96%", change: "+2%" },
                      { label: "Response Time", value: "2.4h", change: "-15%" }
                    ].map((stat, idx) => (
                      <motion.div
                        key={idx}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ delay: 0.8 + idx * 0.1 }}
                        className="bg-white/5 rounded-xl p-4 border border-white/10"
                      >
                        <div className="text-2xl font-bold text-blue-100">{stat.value}</div>
                        <div className="text-xs text-blue-200/70 mb-1">{stat.label}</div>
                        <div className="text-xs text-green-400">{stat.change}</div>
                      </motion.div>
                    ))}
                  </div>

                  <div className="flex items-center gap-2 text-sm text-blue-200/70">
                    <Database className="w-4 h-4" />
                    <span>Blockchain verified • Last update: 2 min ago</span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}