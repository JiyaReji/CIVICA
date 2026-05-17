import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { MapPin, Layers, Filter, Shield, AlertCircle, Zap, Droplet, Trash2, Home, Loader2, RefreshCw } from "lucide-react";
import { Button } from "./ui/button";
import { fetchFeedAPI } from "../../services/api";

export function AdvancedMap() {
  const [activeFilters, setActiveFilters] = useState({
    category: "all",
    urgency: "all",
    status: "all"
  });
  const [viewMode, setViewMode] = useState<"street" | "satellite">("street");
  const [showHeatmap, setShowHeatmap] = useState(false);
  const [issues, setIssues] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadIssues();
  }, []);

  const loadIssues = async () => {
    setLoading(true);
    try {
      const data = await fetchFeedAPI();
      // Use real latitude/longitude when available to place markers,
      // falling back to deterministic pseudo positions for older data.
      const issuesWithCoords = Array.isArray(data) ? data : [];

      const issuesWithValidCoords = issuesWithCoords.filter((issue: any) =>
        typeof issue.latitude === "number" &&
        !Number.isNaN(issue.latitude) &&
        typeof issue.longitude === "number" &&
        !Number.isNaN(issue.longitude)
      );

      let minLat = 0;
      let maxLat = 0;
      let minLng = 0;
      let maxLng = 0;

      if (issuesWithValidCoords.length > 0) {
        minLat = Math.min(...issuesWithValidCoords.map((i: any) => i.latitude));
        maxLat = Math.max(...issuesWithValidCoords.map((i: any) => i.latitude));
        minLng = Math.min(...issuesWithValidCoords.map((i: any) => i.longitude));
        maxLng = Math.max(...issuesWithValidCoords.map((i: any) => i.longitude));
      }

      const mappedIssues = issuesWithCoords.map((issue: any) => {
        let x: number;
        let y: number;

        const hasCoords =
          typeof issue.latitude === "number" &&
          !Number.isNaN(issue.latitude) &&
          typeof issue.longitude === "number" &&
          !Number.isNaN(issue.longitude) &&
          issuesWithValidCoords.length > 0;

        if (hasCoords) {
          const lngRange = maxLng - minLng || 1;
          const latRange = maxLat - minLat || 1;

          // Normalize to a 10–90% viewport with aspect-corrected orientation
          x = ((issue.longitude - minLng) / lngRange) * 80 + 10;
          y = ((maxLat - issue.latitude) / latRange) * 80 + 10;
        } else {
          // Deterministic pseudo-random placement based on ID
          x = (issue.id * 137) % 90 + 5;
          y = (issue.id * 263) % 80 + 10;
        }

        return {
          id: issue.id,
          x,
          y,
          category: getCategoryFromType(issue.issue_type || ""),
          urgency: (issue.urgency_level || "medium").toLowerCase(),
          verified: !!issue.blockchain_hash,
          status: (issue.status || "").toLowerCase(),
          title: issue.title || "Reported issue"
        };
      });

      setIssues(mappedIssues);
    } catch (err) {
      console.error("Failed to load map data", err);
      setIssues([]);
    } finally {
      setLoading(false);
    }
  };

  const getCategoryFromType = (type: string) => {
    const t = type.toLowerCase();
    if (t.includes("road") || t.includes("pothole")) return "road";
    if (t.includes("water") || t.includes("pipe")) return "water";
    if (t.includes("waste") || t.includes("garbage")) return "waste";
    if (t.includes("electric") || t.includes("power")) return "electricity";
    return "safety";
  };

  const categories = [
    { id: "all", name: "All Categories", icon: Layers, color: "blue" },
    { id: "road", name: "Road", icon: Home, color: "orange" },
    { id: "water", name: "Water", icon: Droplet, color: "cyan" },
    { id: "waste", name: "Waste", icon: Trash2, color: "green" },
    { id: "electricity", name: "Electricity", icon: Zap, color: "yellow" },
    { id: "safety", name: "Safety", icon: Shield, color: "red" }
  ];

  const urgencyLevels = [
    { id: "all", name: "All Levels" },
    { id: "critical", name: "Critical", color: "red" },
    { id: "high", name: "High", color: "orange" },
    { id: "medium", name: "Medium", color: "yellow" },
    { id: "low", name: "Low", color: "green" }
  ];

  const getMarkerColor = (urgency: string) => {
    switch (urgency) {
      case "critical": return "bg-red-500";
      case "high": return "bg-orange-500";
      case "medium": return "bg-yellow-500";
      case "low": return "bg-green-500";
      default: return "bg-blue-500";
    }
  };

  const filteredIssues = issues.filter(issue => {
    if (activeFilters.category !== "all" && issue.category !== activeFilters.category) return false;
    if (activeFilters.urgency !== "all" && issue.urgency !== activeFilters.urgency) return false;
    if (activeFilters.status !== "all") {
      if (activeFilters.status === "pending" && issue.status !== "pending") return false;
      if (activeFilters.status === "resolved" && issue.status !== "resolved") return false;
    }
    return true;
  });

  return (
    <section className="relative py-24 overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#0A1628] via-[#0F1F3A] to-[#0A1628]" />

      <div className="relative z-10 w-full max-w-7xl mx-auto px-6">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="mb-8 flex justify-between items-end"
        >
          <div>
            <h2 className="text-5xl font-bold text-blue-100 mb-4">
              Smart City Map
            </h2>
            <p className="text-xl text-blue-200/70">
              Real-time geospatial intelligence and hotspot monitoring
            </p>
          </div>
          <Button onClick={loadIssues} variant="outline" className="gap-2 bg-white/5 border-white/10 text-blue-200 hover:text-white">
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            Refresh Data
          </Button>
        </motion.div>

        {/* Map Container */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Filters Panel */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="space-y-6"
          >
            {/* Category Filter */}
            <div className="bg-white/5 backdrop-blur-xl rounded-2xl p-6 border border-white/10">
              <div className="flex items-center gap-2 mb-4">
                <Filter className="w-5 h-5 text-blue-400" />
                <h3 className="font-bold text-blue-100">Category Filter</h3>
              </div>
              <div className="space-y-2">
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setActiveFilters({ ...activeFilters, category: cat.id })}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeFilters.category === cat.id
                        ? `bg-${cat.color}-500/20 border border-${cat.color}-500/50`
                        : "bg-white/5 border border-transparent hover:bg-white/10"
                      }`}
                  >
                    <cat.icon className={`w-4 h-4 text-${cat.color}-400`} />
                    <span className="text-sm text-blue-100">{cat.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Urgency Filter */}
            <div className="bg-white/5 backdrop-blur-xl rounded-2xl p-6 border border-white/10">
              <div className="flex items-center gap-2 mb-4">
                <AlertCircle className="w-5 h-5 text-blue-400" />
                <h3 className="font-bold text-blue-100">Urgency Level</h3>
              </div>
              <div className="space-y-2">
                {urgencyLevels.map((level) => (
                  <button
                    key={level.id}
                    onClick={() => setActiveFilters({ ...activeFilters, urgency: level.id })}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all ${activeFilters.urgency === level.id
                        ? "bg-white/20 border border-white/30"
                        : "bg-white/5 border border-transparent hover:bg-white/10"
                      }`}
                  >
                    <span className="text-sm text-blue-100">{level.name}</span>
                    {level.color && (
                      <div className={`w-3 h-3 rounded-full bg-${level.color}-500`} />
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Status Filter */}
            <div className="bg-white/5 backdrop-blur-xl rounded-2xl p-6 border border-white/10">
              <h3 className="font-bold text-blue-100 mb-4">Status Overlay</h3>
              <div className="space-y-2">
                <button
                  onClick={() => setActiveFilters({ ...activeFilters, status: "all" })}
                  className={`w-full px-4 py-3 rounded-xl transition-all text-sm ${activeFilters.status === "all"
                      ? "bg-white/20 border border-white/30 text-blue-100"
                      : "bg-white/5 text-blue-200/70 hover:bg-white/10"
                    }`}
                >
                  All Issues
                </button>
                <button
                  onClick={() => setActiveFilters({ ...activeFilters, status: "pending" })}
                  className={`w-full px-4 py-3 rounded-xl transition-all text-sm ${activeFilters.status === "pending"
                      ? "bg-white/20 border border-white/30 text-blue-100"
                      : "bg-white/5 text-blue-200/70 hover:bg-white/10"
                    }`}
                >
                  Pending Only
                </button>
                <button
                  onClick={() => setActiveFilters({ ...activeFilters, status: "resolved" })}
                  className={`w-full px-4 py-3 rounded-xl transition-all text-sm ${activeFilters.status === "resolved"
                      ? "bg-white/20 border border-white/30 text-blue-100"
                      : "bg-white/5 text-blue-200/70 hover:bg-white/10"
                    }`}
                >
                  Resolved Only
                </button>
              </div>
            </div>

            {/* Heatmap Toggle */}
            <div className="bg-white/5 backdrop-blur-xl rounded-2xl p-6 border border-white/10">
              <button
                onClick={() => setShowHeatmap(!showHeatmap)}
                className={`w-full px-4 py-3 rounded-xl transition-all ${showHeatmap
                    ? "bg-gradient-to-r from-red-500/20 to-orange-500/20 border border-red-500/50"
                    : "bg-white/5 hover:bg-white/10"
                  }`}
              >
                <span className="text-sm font-medium text-blue-100">
                  {showHeatmap ? "Hide Heatmap" : "Show Heatmap"}
                </span>
              </button>
            </div>
          </motion.div>

          {/* Map Viewer */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-3"
          >
            <div className="bg-white/5 backdrop-blur-xl rounded-2xl p-6 border border-white/10">
              {/* Map Controls */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Shield className="w-5 h-5 text-green-400" />
                  <span className="text-sm text-blue-100">Blockchain-Verified Markers</span>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant={viewMode === "street" ? "default" : "outline"}
                    onClick={() => setViewMode("street")}
                    className={viewMode === "street" ? "bg-blue-600" : ""}
                  >
                    Street
                  </Button>
                  <Button
                    size="sm"
                    variant={viewMode === "satellite" ? "default" : "outline"}
                    onClick={() => setViewMode("satellite")}
                    className={viewMode === "satellite" ? "bg-blue-600" : ""}
                  >
                    Satellite
                  </Button>
                </div>
              </div>

              {/* Map Area */}
              <div className="relative h-[600px] bg-gradient-to-br from-slate-800 to-slate-900 rounded-xl overflow-hidden border border-white/10">
                  {/* Loading Overlay */}
                  {loading && (
                    <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm">
                      <Loader2 className="w-10 h-10 text-blue-400 animate-spin" />
                    </div>
                  )}

                  {/* Empty State */}
                  {!loading && filteredIssues.length === 0 && (
                    <div className="absolute inset-0 z-10 flex items-center justify-center">
                      <div className="text-center px-6">
                        <p className="text-blue-100 font-semibold mb-1">
                          No issues to display yet
                        </p>
                        <p className="text-sm text-blue-200/70">
                          Report a new civic issue to see live markers appear on the smart city map.
                        </p>
                      </div>
                    </div>
                  )}

                {/* Map Background */}
                <div
                  className="absolute inset-0 opacity-30"
                  style={{
                    backgroundImage: viewMode === "satellite"
                      ? `url('https://images.unsplash.com/photo-1603466183710-70b84997a93f?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxjaXR5JTIwbWFwJTIwYWVyaWFsfGVufDF8fHx8MTc3MTM1NTE2M3ww&ixlib=rb-4.1.0&q=80&w=1080')`
                      : "none",
                    backgroundSize: "cover",
                    backgroundPosition: "center"
                  }}
                />

                {/* Grid Lines */}
                {viewMode === "street" && (
                  <div className="absolute inset-0 opacity-20">
                    <div className="absolute inset-0" style={{
                      backgroundImage: `linear-gradient(to right, rgba(59, 130, 246, 0.2) 1px, transparent 1px),
                                       linear-gradient(to bottom, rgba(59, 130, 246, 0.2) 1px, transparent 1px)`,
                      backgroundSize: '60px 60px'
                    }} />
                  </div>
                )}

                {/* Heatmap Overlay */}
                {showHeatmap && (
                  <div className="absolute inset-0 opacity-60" style={{
                    background: `radial-gradient(circle at 30% 40%, rgba(239, 68, 68, 0.6) 0%, transparent 25%),
                                radial-gradient(circle at 60% 30%, rgba(239, 68, 68, 0.7) 0%, transparent 20%),
                                radial-gradient(circle at 45% 65%, rgba(249, 115, 22, 0.5) 0%, transparent 30%),
                                radial-gradient(circle at 25% 70%, rgba(249, 115, 22, 0.5) 0%, transparent 25%),
                                radial-gradient(circle at 70% 50%, rgba(234, 179, 8, 0.3) 0%, transparent 20%)`
                  }} />
                )}

                {/* Issue Markers */}
                {filteredIssues.map((marker) => (
                  <motion.div
                    key={marker.id}
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    whileHover={{ scale: 1.3 }}
                    className="absolute cursor-pointer group"
                    style={{ left: `${marker.x}%`, top: `${marker.y}%` }}
                  >
                    <div className="relative">
                      {/* Pulse Effect */}
                      <motion.div
                        className={`absolute inset-0 rounded-full ${getMarkerColor(marker.urgency)} opacity-50`}
                        animate={{
                          scale: [1, 2, 1],
                          opacity: [0.5, 0, 0.5]
                        }}
                        transition={{
                          duration: 2,
                          repeat: Infinity,
                          ease: "easeInOut"
                        }}
                      />

                      {/* Marker Pin */}
                      <div className={`w-6 h-6 rounded-full ${getMarkerColor(marker.urgency)} border-2 border-white shadow-lg flex items-center justify-center`}>
                        <MapPin className="w-3 h-3 text-white" />
                      </div>

                      {/* Verified Badge */}
                      {marker.verified && (
                        <div className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full border border-white flex items-center justify-center">
                          <Shield className="w-2 h-2 text-white" />
                        </div>
                      )}

                      {/* Tooltip */}
                      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-max max-w-[200px] bg-black/80 text-white text-xs p-2 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-20">
                        <div className="font-bold truncate">{marker.title}</div>
                        <div className="capitalize text-white/70">{marker.category} • {marker.urgency}</div>
                      </div>
                    </div>
                  </motion.div>
                ))}

                {/* Hotspot Zones */}
                <div className="absolute top-4 left-4 bg-black/50 backdrop-blur-sm rounded-lg p-3 border border-white/20">
                  <div className="text-xs text-white/70 mb-1">Hotspot Zones Detected</div>
                  <div className="text-2xl font-bold text-white">3</div>
                </div>

                {/* AI Suggestion */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1 }}
                  className="absolute bottom-4 left-4 right-4 bg-blue-600/90 backdrop-blur-sm rounded-lg p-4 border border-blue-400/50"
                >
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-white flex-shrink-0 mt-0.5" />
                    <div>
                      <div className="font-medium text-white mb-1">AI Insight</div>
                      <div className="text-sm text-blue-100">
                        {issues.length > 5
                          ? `High variance in issue density detected. ${issues.length} active issues monitored on the grid.`
                          : "Monitoring active grid. Report more issues to generate AI insights."}
                      </div>
                    </div>
                  </div>
                </motion.div>

                {/* Zoom Controls */}
                <div className="absolute top-4 right-4 flex flex-col gap-2">
                  <button className="w-10 h-10 bg-black/50 backdrop-blur-sm rounded-lg flex items-center justify-center text-white hover:bg-black/70 transition-colors border border-white/20">
                    +
                  </button>
                  <button className="w-10 h-10 bg-black/50 backdrop-blur-sm rounded-lg flex items-center justify-center text-white hover:bg-black/70 transition-colors border border-white/20">
                    −
                  </button>
                </div>
              </div>

              {/* Map Stats */}
              <div className="grid grid-cols-4 gap-4 mt-4">
                <div className="bg-white/5 rounded-lg p-3 border border-white/10">
                  <div className="text-xs text-blue-200/70 mb-1">Total Markers</div>
                  <div className="text-2xl font-bold text-blue-100">{issues.length}</div>
                </div>
                <div className="bg-white/5 rounded-lg p-3 border border-white/10">
                  <div className="text-xs text-blue-200/70 mb-1">Hotspots</div>
                  <div className="text-2xl font-bold text-orange-400">3</div>
                </div>
                <div className="bg-white/5 rounded-lg p-3 border border-white/10">
                  <div className="text-xs text-blue-200/70 mb-1">Verified</div>
                  <div className="text-2xl font-bold text-green-400">100%</div>
                </div>
                <div className="bg-white/5 rounded-lg p-3 border border-white/10">
                  <div className="text-xs text-blue-200/70 mb-1">Avg Response</div>
                  <div className="text-2xl font-bold text-blue-100">2.4h</div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
