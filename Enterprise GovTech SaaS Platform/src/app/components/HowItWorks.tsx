import { motion } from "motion/react";
import { Brain, Shield, BarChart3 } from "lucide-react";

export function HowItWorks() {
  const features = [
    {
      icon: Brain,
      title: "AI Complaint Intelligence",
      items: [
        "NLP classification",
        "Sentiment detection",
        "Urgency prioritization"
      ],
      gradient: "from-blue-500 to-cyan-500"
    },
    {
      icon: Shield,
      title: "Blockchain Transparency Layer",
      items: [
        "Immutable complaint logs",
        "Tamper-proof verification",
        "Public trust scoring"
      ],
      gradient: "from-indigo-500 to-purple-500"
    },
    {
      icon: BarChart3,
      title: "Smart City Impact Dashboard",
      items: [
        "Live analytics",
        "Heatmaps",
        "Resolution efficiency tracking"
      ],
      gradient: "from-purple-500 to-pink-500"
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
            How CIVICA Works
          </h2>
          <p className="text-xl text-blue-200/70 max-w-2xl mx-auto">
            Three-layer intelligent infrastructure for modern civic engagement
          </p>
        </motion.div>

        {/* Feature Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {features.map((feature, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: idx * 0.2 }}
              whileHover={{ y: -8, transition: { duration: 0.3 } }}
              className="group relative"
            >
              {/* Glow Effect */}
              <div className={`absolute inset-0 bg-gradient-to-r ${feature.gradient} opacity-0 group-hover:opacity-20 rounded-3xl blur-xl transition-opacity duration-500`} />
              
              {/* Card */}
              <div className="relative h-full bg-white/5 backdrop-blur-xl rounded-3xl p-8 border border-white/10 hover:border-white/20 transition-all duration-500 shadow-2xl">
                {/* Number Badge */}
                <div className="absolute -top-4 -left-4 w-12 h-12 rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white font-bold text-xl shadow-lg">
                  {idx + 1}
                </div>

                {/* Icon */}
                <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${feature.gradient} flex items-center justify-center mb-6 shadow-lg`}>
                  <feature.icon className="w-8 h-8 text-white" />
                </div>

                {/* Title */}
                <h3 className="text-2xl font-bold text-blue-100 mb-4">
                  {feature.title}
                </h3>

                {/* Items */}
                <ul className="space-y-3">
                  {feature.items.map((item, itemIdx) => (
                    <li key={itemIdx} className="flex items-start gap-3">
                      <div className="w-1.5 h-1.5 rounded-full bg-blue-400 mt-2 flex-shrink-0" />
                      <span className="text-blue-200/80">{item}</span>
                    </li>
                  ))}
                </ul>

                {/* Bottom Accent */}
                <div className={`mt-8 h-1 w-full bg-gradient-to-r ${feature.gradient} rounded-full opacity-50`} />
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
