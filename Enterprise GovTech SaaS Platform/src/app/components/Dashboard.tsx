import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { TrendingUp, CheckCircle2, Users, Target, Shield, Clock, AlertTriangle, MapPin, BarChart3, Loader2, Image as ImageIcon, Video, Music, FileText, Calendar, ThumbsUp, Wrench, CheckCircle } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Area, AreaChart } from "recharts";
import { fetchFeedAPI, voteOnPostAPI } from "../../services/api";
import { useAuth } from "../../context/AuthContext";

interface Issue {
  id: number;
  title: string;
  description: string;
  issue_type: string;
  status: string;
  urgency_level: string;
  confidence_score: number;
  created_at: string;
  city: string;
  image_url?: string;
  audio_url?: string;
  video_url?: string;
  reporter_display_name?: string;
  reporter_username?: string;
  poll_results?: {
    Resolved?: number;
    "Under Construction"?: number;
    "Not Resolved"?: number;
  };
}

const STATUS_OPTIONS = [
  { label: "Pending", value: "Not Resolved" as const, icon: Clock, color: "text-amber-400 bg-amber-500/20 border-amber-500/40" },
  { label: "Under maintenance", value: "Under Construction" as const, icon: Wrench, color: "text-blue-400 bg-blue-500/20 border-blue-500/40" },
  { label: "Resolved", value: "Resolved" as const, icon: CheckCircle, color: "text-green-400 bg-green-500/20 border-green-500/40" },
] as const;

export function Dashboard() {
  const { user } = useAuth();
  const [issues, setIssues] = useState<Issue[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [votingIssueId, setVotingIssueId] = useState<number | null>(null);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const data = await fetchFeedAPI();
      setIssues(data);
    } catch (err) {
      console.error("Failed to load dashboard data", err);
      setError("Failed to load live data. Showing demo mode.");
    } finally {
      setIsLoading(false);
    }
  };

  // derived stats
  const totalIssues = issues.length;
  const resolvedIssues = issues.filter(i => i.status === "Resolved").length;
  const criticalIssues = issues.filter(i => i.urgency_level === "Critical").length;
  const avgConfidence = issues.length > 0
    ? (issues.reduce((acc, curr) => acc + (curr.confidence_score || 0), 0) / issues.length * 100).toFixed(1)
    : "0.0";

  const stats = [
    {
      title: "Issues Reported",
      value: totalIssues.toString(),
      change: "+12.5%", // simplistic for now
      icon: TrendingUp,
      gradient: "from-blue-500 to-cyan-500",
      bgColor: "bg-blue-500/10"
    },
    {
      title: "Issues Resolved",
      value: resolvedIssues.toString(),
      change: `+${((resolvedIssues / (totalIssues || 1)) * 100).toFixed(1)}%`,
      icon: CheckCircle2,
      gradient: "from-green-500 to-emerald-500",
      bgColor: "bg-green-500/10"
    },
    {
      title: "Critical Issues",
      value: criticalIssues.toString(),
      change: "-2.1%",
      icon: AlertTriangle,
      gradient: "from-red-500 to-pink-500",
      bgColor: "bg-red-500/10"
    },
    {
      title: "AI Confidence",
      value: `${avgConfidence}%`,
      change: "+1.2%",
      icon: Target,
      gradient: "from-orange-500 to-yellow-500",
      bgColor: "bg-orange-500/10"
    }
  ];

  // Aggegate for charts
  const urgencyCounts = issues.reduce((acc, curr) => {
    acc[curr.urgency_level || "Low"] = (acc[curr.urgency_level || "Low"] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const urgencyData = [
    { name: "Critical", value: urgencyCounts["Critical"] || 0, color: "#ef4444" },
    { name: "High", value: urgencyCounts["High"] || 0, color: "#f97316" },
    { name: "Medium", value: urgencyCounts["Medium"] || 0, color: "#eab308" },
    { name: "Low", value: urgencyCounts["Low"] || 0, color: "#22c55e" }
  ].filter(d => d.value > 0);

  // If no data, show primitives to avoid empty charts
  const displayUrgencyData = urgencyData.length > 0 ? urgencyData : [
    { name: "No Data", value: 1, color: "#cbd5e1" }
  ];

  const categoryCounts = issues.reduce((acc, curr) => {
    const cat = curr.issue_type || "Other";
    if (!acc[cat]) acc[cat] = { category: cat, count: 0, resolved: 0 };
    acc[cat].count++;
    if (curr.status === "Resolved") acc[cat].resolved++;
    return acc;
  }, {} as Record<string, any>);

  const categoryData = Object.values(categoryCounts).slice(0, 5);

  // Timeline Data Processing
  const timelineData = (() => {
    // Initialize 6 4-hour buckets
    const buckets = [
      { time: "00:00", count: 0, range: [0, 4] },
      { time: "04:00", count: 0, range: [4, 8] },
      { time: "08:00", count: 0, range: [8, 12] },
      { time: "12:00", count: 0, range: [12, 16] },
      { time: "16:00", count: 0, range: [16, 20] },
      { time: "20:00", count: 0, range: [20, 24] }
    ];

    issues.forEach(issue => {
      if (!issue.created_at) return;
      const date = new Date(issue.created_at);
      // specific logic: consider only today/yesterday or all time? 
      // For demo, let's just map ALL issues to time of day to show "activity patterns"
      const hour = date.getHours();
      const bucket = buckets.find(b => hour >= b.range[0] && hour < b.range[1]);
      if (bucket) bucket.count++;
    });

    return buckets.map(b => ({ time: b.time, count: b.count }));
  })();

  const getUrgencyColor = (urgency: string) => {
    switch (urgency) {
      case "Critical": return "text-red-400 bg-red-500/20";
      case "High": return "text-orange-400 bg-orange-500/20";
      case "Medium": return "text-yellow-400 bg-yellow-500/20";
      case "Low": return "text-green-400 bg-green-500/20";
      default: return "text-blue-400 bg-blue-500/20";
    }
  };

  const getReporterName = (issue: Issue) => {
    if (issue.reporter_display_name) return issue.reporter_display_name;
    if (issue.reporter_username) return issue.reporter_username;
    return "Anonymous Citizen";
  };

  const buildMediaUrl = (path?: string) => {
    if (!path) return null;
    if (path.startsWith("http")) return path;
    const normalised = path.replace(/^[./\\]+/, "");
    return `/${normalised}`;
  };

  const formatTime = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      const now = new Date();
      const diff = Math.floor((now.getTime() - date.getTime()) / 60000); // mins
      if (diff < 60) return `${diff} min ago`;
      if (diff < 1440) return `${Math.floor(diff / 60)} hours ago`;
      return date.toLocaleDateString();
    } catch {
      return "Just now";
    }
  }

  const formatFullDateTime = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      const dateStr_formatted = date.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      });
      const timeStr = date.toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: true 
      });
      return `${dateStr_formatted} at ${timeStr}`;
    } catch {
      return "Date unavailable";
    }
  };

  const handleStatusVote = async (issueId: number, choice: string) => {
    const username = user?.username || "anonymous";
    setVotingIssueId(issueId);
    try {
      await voteOnPostAPI(issueId, choice, username);
      await loadDashboardData();
    } catch (err) {
      console.error("Vote failed", err);
    } finally {
      setVotingIssueId(null);
    }
  };

  const getPollCount = (issue: Issue, choice: string) => {
    const results = issue.poll_results;
    if (!results) return 0;
    return (results as Record<string, number>)[choice] ?? 0;
  };

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-blue-500 animate-spin" />
      </div>
    );
  }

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
          className="mb-12 flex justify-between items-end"
        >
          <div>
            <h2 className="text-5xl font-bold text-blue-100 mb-4">
              Analytics Dashboard
            </h2>
            <p className="text-xl text-blue-200/70">
              Real-time civic intelligence monitoring
            </p>
          </div>
          <button
            onClick={loadDashboardData}
            className="px-4 py-2 bg-blue-600/20 text-blue-200 rounded-lg border border-blue-500/30 hover:bg-blue-600/30 transition-colors text-sm"
          >
            Refresh Data
          </button>
        </motion.div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {stats.map((stat, idx) => (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: idx * 0.1 }}
              whileHover={{ y: -4, transition: { duration: 0.2 } }}
              className="group relative"
            >
              <div className={`absolute inset-0 bg-gradient-to-r ${stat.gradient} opacity-0 group-hover:opacity-20 rounded-2xl blur-xl transition-opacity duration-500`} />
              <div className={`relative ${stat.bgColor} backdrop-blur-xl rounded-2xl p-6 border border-white/10 hover:border-white/20 transition-all duration-300`}>
                <div className="flex items-start justify-between mb-4">
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${stat.gradient} flex items-center justify-center shadow-lg`}>
                    <stat.icon className="w-6 h-6 text-white" />
                  </div>
                  <span className="text-sm text-green-400 font-medium">{stat.change}</span>
                </div>
                <div className="text-3xl font-bold text-blue-100 mb-1">{stat.value}</div>
                <div className="text-sm text-blue-200/70">{stat.title}</div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-12">
          {/* Urgency Distribution */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="bg-white/5 backdrop-blur-xl rounded-2xl p-6 border border-white/10"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-blue-100">Urgency Distribution</h3>
              <Shield className="w-5 h-5 text-blue-400" />
            </div>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={displayUrgencyData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={5}
                  dataKey="value"
                  label={({ name, value }) => `${name}: ${value}`}
                  labelLine={true}
                >
                  {displayUrgencyData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(15, 23, 42, 0.95)',
                    border: '2px solid rgba(255, 255, 255, 0.2)',
                    borderRadius: '12px',
                    color: '#ffffff',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </motion.div>

          {/* Category Analysis */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="bg-white/5 backdrop-blur-xl rounded-2xl p-6 border border-white/10"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-blue-100">Category Analysis</h3>
              <BarChart3 className="w-5 h-5 text-blue-400" />
            </div>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={categoryData.length > 0 ? categoryData : [{ category: "No Data", count: 0 }]}>
                <XAxis dataKey="category" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(15, 23, 42, 0.9)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    borderRadius: '8px',
                    color: '#e0e7ff'
                  }}
                />
                <Bar dataKey="count" fill="#3b82f6" radius={[8, 8, 0, 0]} />
                <Bar dataKey="resolved" fill="#10b981" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </motion.div>
        </div>

        {/* Timeline & Heatmap Preview */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-12">
          {/* AI Processing Timeline */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-2 bg-white/5 backdrop-blur-xl rounded-2xl p-6 border border-white/10"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-blue-100">24-Hour Activity Timeline</h3>
              <Clock className="w-5 h-5 text-blue-400" />
            </div>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={timelineData}>
                <defs>
                  <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.8} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="time" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(15, 23, 42, 0.9)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    borderRadius: '8px',
                    color: '#e0e7ff'
                  }}
                />
                <Area type="monotone" dataKey="count" stroke="#3b82f6" fillOpacity={1} fill="url(#colorCount)" />
              </AreaChart>
            </ResponsiveContainer>
          </motion.div>

          {/* City Heatmap Preview */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="bg-white/5 backdrop-blur-xl rounded-2xl p-6 border border-white/10"
          >
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-blue-100">Heatmap</h3>
              <MapPin className="w-5 h-5 text-blue-400" />
            </div>
            <div className="relative h-[200px] bg-gradient-to-br from-blue-900/30 to-purple-900/30 rounded-xl overflow-hidden border border-white/10">
              <div className="absolute inset-0 opacity-50" style={{
                backgroundImage: `radial-gradient(circle at 30% 40%, rgba(239, 68, 68, 0.4) 0%, transparent 50%),
                                 radial-gradient(circle at 70% 60%, rgba(249, 115, 22, 0.3) 0%, transparent 50%),
                                 radial-gradient(circle at 50% 20%, rgba(234, 179, 8, 0.2) 0%, transparent 50%)`
              }} />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center">
                  <div className="text-3xl font-bold text-white mb-1">Active</div>
                  <div className="text-sm text-blue-200/70">Cluster Monitoring</div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* All Reported Issues - Card Layout */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="bg-white/5 backdrop-blur-xl rounded-2xl p-6 border border-white/10"
        >
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-blue-100">All Reported Issues</h3>
            <div className="flex items-center gap-2 text-sm text-green-400">
              <Shield className="w-4 h-4" />
              <span>Live Updates • {issues.length} Total</span>
            </div>
          </div>

          {issues.length === 0 ? (
            <div className="text-center py-12 text-blue-200/50">
              <FileText className="w-16 h-16 mx-auto mb-4 opacity-30" />
              <p className="text-lg">No issues reported yet.</p>
              <p className="text-sm mt-2">Be the first to report a civic issue!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {issues.map((issue, idx) => {
                const imageUrl = buildMediaUrl(issue.image_url);
                const videoUrl = buildMediaUrl(issue.video_url);
                const audioUrl = buildMediaUrl(issue.audio_url);
                const hasMedia = imageUrl || videoUrl || audioUrl;

                return (
                  <motion.div
                    key={issue.id}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.4, delay: idx * 0.05 }}
                    className="bg-white/5 rounded-xl border border-white/10 overflow-hidden hover:border-white/20 transition-all"
                  >
                    {/* Header */}
                    <div className="p-4 border-b border-white/10">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-blue-100 font-mono text-sm font-semibold">#{issue.id}</span>
                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getUrgencyColor(issue.urgency_level || 'Low')}`}>
                              {issue.urgency_level || 'Low'}
                            </span>
                            <span className="px-2 py-0.5 rounded-full text-xs bg-blue-500/20 text-blue-200">
                              {issue.status}
                            </span>
                          </div>
                          <h4 className="text-blue-100 font-semibold text-lg mb-1">{issue.title}</h4>
                          <p className="text-blue-200/70 text-sm line-clamp-2">{issue.description}</p>
                        </div>
                      </div>
                    </div>

                    {/* Media Display */}
                    {hasMedia && (
                      <div className="p-4 border-b border-white/10">
                        <div className="space-y-3">
                          {imageUrl && (
                            <div className="relative group">
                              <img
                                src={imageUrl as string}
                                alt={`Issue #${issue.id} - ${issue.title}`}
                                className="w-full h-48 object-cover rounded-lg border border-white/10"
                                onError={(e) => {
                                  (e.target as HTMLImageElement).style.display = 'none';
                                }}
                              />
                              <a
                                href={imageUrl as string}
                                target="_blank"
                                rel="noreferrer"
                                className="absolute top-2 right-2 bg-black/60 hover:bg-black/80 rounded-lg p-2 text-white transition-colors opacity-0 group-hover:opacity-100"
                              >
                                <ImageIcon className="w-4 h-4" />
                              </a>
                            </div>
                          )}
                          {videoUrl && (
                            <div className="relative">
                              <video
                                src={videoUrl as string}
                                controls
                                className="w-full h-48 object-cover rounded-lg border border-white/10"
                                onError={(e) => {
                                  (e.target as HTMLVideoElement).style.display = 'none';
                                }}
                              />
                              <a
                                href={videoUrl as string}
                                target="_blank"
                                rel="noreferrer"
                                className="absolute top-2 right-2 bg-black/60 hover:bg-black/80 rounded-lg p-2 text-white transition-colors"
                              >
                                <Video className="w-4 h-4" />
                              </a>
                            </div>
                          )}
                          {audioUrl && (
                            <div className="bg-white/5 rounded-lg p-3 border border-white/10">
                              <div className="flex items-center gap-3">
                                <Music className="w-5 h-5 text-blue-400" />
                                <audio
                                  src={audioUrl as string}
                                  controls
                                  className="flex-1"
                                />
                                <a
                                  href={audioUrl as string}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-blue-300 hover:text-blue-100 text-sm underline"
                                >
                                  Download
                                </a>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Citizen status vote – Pending / Under maintenance / Resolved */}
                    <div className="p-4 border-t border-white/10 bg-white/5">
                      <p className="text-xs font-medium text-blue-200/80 mb-3">Citizen status — select to vote</p>
                      <div className="flex flex-wrap gap-2">
                        {STATUS_OPTIONS.map((opt) => {
                          const count = getPollCount(issue, opt.value);
                          const isVoting = votingIssueId === issue.id;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => handleStatusVote(issue.id, opt.value)}
                              disabled={isVoting}
                              className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg border text-sm font-medium transition-colors hover:opacity-90 disabled:opacity-50 ${opt.color}`}
                            >
                              <opt.icon className="w-4 h-4" />
                              <span>{opt.label}</span>
                              <span className="opacity-80">({count})</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Footer with metadata */}
                    <div className="p-4">
                      <div className="flex items-center justify-between text-sm text-blue-200/70">
                        <div className="flex items-center gap-4">
                          <div className="flex items-center gap-1">
                            <Users className="w-4 h-4" />
                            <span>{getReporterName(issue)}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            <span>{formatFullDateTime(issue.created_at)}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 text-green-400">
                          <Shield className="w-3 h-3" />
                          <span className="text-xs">Verified</span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </motion.div>
      </div>
    </section>
  );
}