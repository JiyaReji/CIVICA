import { motion } from "motion/react";
import { X, Check, Shield, Zap, Lock, Eye } from "lucide-react";

export function TrustSection() {
  const comparison = [
    {
      feature: "Complaint Classification",
      traditional: "Manual sorting by staff",
      civica: "AI-powered NLP automation",
      icon: Zap
    },
    {
      feature: "Response Prioritization",
      traditional: "First-come, first-served",
      civica: "Intelligent urgency scoring",
      icon: Shield
    },
    {
      feature: "Data Integrity",
      traditional: "Centralized databases",
      civica: "Immutable blockchain ledger",
      icon: Lock
    },
    {
      feature: "Transparency",
      traditional: "Limited public access",
      civica: "Real-time accountability metrics",
      icon: Eye
    }
  ];

  return (
    <section className="relative py-24 overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#0A1628] via-[#1A2744] to-[#0A1628]" />
      
      <div className="relative z-10 w-full max-w-7xl mx-auto px-6">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="text-5xl font-bold text-blue-100 mb-4">
            Why CIVICA is Revolutionary
          </h2>
          <p className="text-xl text-blue-200/70 max-w-2xl mx-auto">
            Next-generation civic infrastructure vs. legacy systems
          </p>
        </motion.div>

        {/* Comparison Table */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="bg-white/5 backdrop-blur-xl rounded-3xl overflow-hidden border border-white/10"
        >
          {/* Header Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-px bg-white/10">
            <div className="bg-[#0A1628] p-6">
              <h3 className="font-bold text-blue-100 text-lg">Feature</h3>
            </div>
            <div className="bg-[#0A1628] p-6">
              <div className="flex items-center gap-2">
                <X className="w-5 h-5 text-red-400" />
                <h3 className="font-bold text-blue-100 text-lg">Traditional Systems</h3>
              </div>
            </div>
            <div className="bg-gradient-to-r from-blue-900/50 to-indigo-900/50 p-6 border-2 border-blue-500/30 rounded-tr-3xl">
              <div className="flex items-center gap-2">
                <Check className="w-5 h-5 text-green-400" />
                <h3 className="font-bold text-blue-100 text-lg">CIVICA Platform</h3>
              </div>
            </div>
          </div>

          {/* Feature Rows */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-px bg-white/10">
            {comparison.map((item, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: idx * 0.1 }}
                className="contents"
              >
                {/* Feature Name */}
                <div className="bg-[#0A1628] p-6 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center flex-shrink-0">
                    <item.icon className="w-5 h-5 text-white" />
                  </div>
                  <span className="font-medium text-blue-100">{item.feature}</span>
                </div>

                {/* Traditional */}
                <div className="bg-[#0A1628] p-6 flex items-center gap-3">
                  <X className="w-5 h-5 text-red-400 flex-shrink-0" />
                  <span className="text-blue-200/60">{item.traditional}</span>
                </div>

                {/* CIVICA */}
                <div className={`bg-gradient-to-r from-blue-900/20 to-indigo-900/20 p-6 flex items-center gap-3 ${
                  idx === comparison.length - 1 ? "rounded-br-3xl" : ""
                }`}>
                  <Check className="w-5 h-5 text-green-400 flex-shrink-0" />
                  <span className="text-blue-100 font-medium">{item.civica}</span>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Key Differentiators */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-12"
        >
          {/* Problem Card */}
          <div className="bg-red-900/10 backdrop-blur-xl rounded-2xl p-8 border border-red-500/20">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-xl bg-red-500/20 flex items-center justify-center">
                <X className="w-6 h-6 text-red-400" />
              </div>
              <h3 className="text-2xl font-bold text-red-100">Traditional Systems</h3>
            </div>
            <ul className="space-y-3">
              <li className="flex items-start gap-3">
                <X className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                <span className="text-red-100/80">Manual classification delays response</span>
              </li>
              <li className="flex items-start gap-3">
                <X className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                <span className="text-red-100/80">Slow, bureaucratic routing</span>
              </li>
              <li className="flex items-start gap-3">
                <X className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                <span className="text-red-100/80">No public transparency</span>
              </li>
              <li className="flex items-start gap-3">
                <X className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                <span className="text-red-100/80">Data can be tampered or lost</span>
              </li>
              <li className="flex items-start gap-3">
                <X className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                <span className="text-red-100/80">Lack of accountability metrics</span>
              </li>
            </ul>
          </div>

          {/* Solution Card */}
          <div className="bg-gradient-to-br from-green-900/20 to-blue-900/20 backdrop-blur-xl rounded-2xl p-8 border border-green-500/30">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-green-500 to-blue-600 flex items-center justify-center">
                <Check className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-2xl font-bold text-green-100">CIVICA Platform</h3>
            </div>
            <ul className="space-y-3">
              <li className="flex items-start gap-3">
                <Check className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                <span className="text-green-100/90">AI-powered instant categorization</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                <span className="text-green-100/90">Smart urgency-based prioritization</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                <span className="text-green-100/90">Immutable blockchain verification</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                <span className="text-green-100/90">Tamper-proof complaint ledger</span>
              </li>
              <li className="flex items-start gap-3">
                <Check className="w-5 h-5 text-green-400 flex-shrink-0 mt-0.5" />
                <span className="text-green-100/90">Real-time public accountability</span>
              </li>
            </ul>
          </div>
        </motion.div>

        {/* Stats Banner */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.6 }}
          className="mt-12 bg-gradient-to-r from-blue-600/20 via-indigo-600/20 to-purple-600/20 backdrop-blur-xl rounded-2xl p-8 border border-blue-500/30"
        >
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 text-center">
            <div>
              <div className="text-4xl font-bold text-blue-100 mb-2">10x</div>
              <div className="text-sm text-blue-200/70">Faster Classification</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-blue-100 mb-2">94%</div>
              <div className="text-sm text-blue-200/70">AI Accuracy Rate</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-blue-100 mb-2">100%</div>
              <div className="text-sm text-blue-200/70">Immutable Records</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-blue-100 mb-2">24/7</div>
              <div className="text-sm text-blue-200/70">Real-time Monitoring</div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
