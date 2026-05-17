import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Camera, Mic, MapPin, Upload, X, Send, Loader2, AlertCircle, CheckCircle2, FileVideo, FileAudio, FileImage, Type } from "lucide-react";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { createPostAPI, generateReportAPI, finalizePostAPI } from "../../services/api";
import { useAuth } from "../../context/AuthContext";

export function ReportIssue() {
  const { user, isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState<"photo" | "video" | "audio" | "text">("photo");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<"idle" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [detectionSuggestion, setDetectionSuggestion] = useState("");

  // Email flow state
  const [issueId, setIssueId] = useState<number | null>(null);
  const [generatedEmail, setGeneratedEmail] = useState("");
  const [emailTarget, setEmailTarget] = useState("authority@gov.in");
  const [emailLocation, setEmailLocation] = useState("");
  const [isGeneratingEmail, setIsGeneratingEmail] = useState(false);
  const [isSendingEmail, setIsSendingEmail] = useState(false);

  // Audio recording state
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);

      // Create preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewUrl(reader.result as string);
      };
      reader.readAsDataURL(selectedFile);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const selectedFile = e.dataTransfer.files[0];
      setFile(selectedFile);
      const reader = new FileReader();
      reader.onloadend = () => setPreviewUrl(reader.result as string);
      reader.readAsDataURL(selectedFile);
    }
  };

  const clearFile = () => {
    setFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const resetEmailFlow = () => {
    setIssueId(null);
    setGeneratedEmail("");
    setEmailLocation("");
    setIsGeneratingEmail(false);
    setIsSendingEmail(false);
    setSuccessMessage("");
  };

  const handleStartRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      recordedChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: "audio/webm" });
        const recordedFile = new File([blob], "recording.webm", { type: "audio/webm" });
        setFile(recordedFile);
        setPreviewUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start();
      mediaRecorderRef.current = mediaRecorder;
      setIsRecording(true);
    } catch (err) {
      console.error("Failed to start recording", err);
      setErrorMessage("Could not access microphone. Please check browser permissions.");
      setSubmitStatus("error");
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleSubmit = async () => {
    if (!isAuthenticated) {
      setErrorMessage("You must be logged in to report an issue.");
      setSubmitStatus("error");
      return;
    }

    if (!description && !file) {
      setErrorMessage("Please provide a description or a file.");
      setSubmitStatus("error");
      return;
    }

    setIsSubmitting(true);
    setSubmitStatus("idle");
    setErrorMessage("");
    setDetectionSuggestion("");

    try {
      const formData = new FormData();
      formData.append("username", user?.username || "anonymous");
      formData.append("description", description);
      formData.append("location_manual", location);
      formData.append("target_email", "authority@gov.in"); // Default for demo

      if (file) {
        formData.append("file", file);
      }

      const response = await createPostAPI(formData);
      const createdIssueId = response.issue_id as number | undefined;
      const finalLocation = response.final_location || location;
      const autoAuthorityEmail = response.department_display || response.authority_email || "General Authority – authority@gov.in";
      const autoGeneratedEmail = response.generated_complaint || "";
      const suggestion = response.detection_suggestion || response.analysis?.detection_suggestion || "";

      // Show suggestion if detection failed (Unknown issue type or low confidence)
      if (suggestion && (response.issue_type === "Unknown" || !response.issue_type || (response.analysis?.confidence || 0) < 0.5)) {
        setDetectionSuggestion(suggestion);
      } else {
        setDetectionSuggestion("");
      }

      if (!createdIssueId) {
        throw new Error("Issue created but no identifier returned from server.");
      }

      // Pre-populate all fields from backend auto-generation (already done in create_post)
      setIssueId(createdIssueId);
      setEmailLocation(finalLocation || location);
      setEmailTarget(autoAuthorityEmail);  // Pre-populate with auto-generated recipient
      setGeneratedEmail(autoGeneratedEmail);  // Pre-populate with auto-generated email body

      // If email wasn't generated in create_post, generate it now via generate_report
      if (!autoGeneratedEmail || autoGeneratedEmail.trim() === "") {
        setIsGeneratingEmail(true);
        try {
          const report = await generateReportAPI(
            createdIssueId,
            finalLocation || location,
            description,
            response.issue_type
          );
          // Update with values from generate_report if they exist
          if (report.generated_complaint) {
            setGeneratedEmail(report.generated_complaint);
          }
          if (report.authority_email) {
            setEmailTarget(report.authority_email);
          }
          if (report.location) {
            setEmailLocation(report.location);
          }
        } catch (genErr) {
          console.error("Failed to generate report email", genErr);
          // Continue anyway - we already have the issue created
        } finally {
          setIsGeneratingEmail(false);
        }
      }

      setSubmitStatus("success");
    } catch (err: any) {
      console.error("Submission failed", err);
      let errorMsg = "Failed to submit issue. Please try again.";
      try {
        const d = err?.message ?? err?.detail ?? err?.error;
        if (typeof d === 'string') errorMsg = d;
        else if (Array.isArray(d)) errorMsg = d.map((x: any) => x?.msg ?? x?.message ?? (typeof x === 'string' ? x : '')).filter(Boolean).join('. ') || errorMsg;
        else if (d && typeof d === 'object') errorMsg = (d as any).msg ?? (d as any).message ?? errorMsg;
        else if (typeof err === 'string') errorMsg = err;
        if (errorMsg.includes('[object Object]')) errorMsg = "Failed to submit issue. Please try again.";
      } catch {
        errorMsg = "An unexpected error occurred. Please try again.";
      }
      setErrorMessage(errorMsg);
      setSubmitStatus("error");
    } finally {
      setIsSubmitting(false);
      setIsGeneratingEmail(false);
    }
  };

  const tabs = [
    { id: "photo", label: "Photo", icon: Camera },
    { id: "video", label: "Video", icon: FileVideo },
    { id: "audio", label: "Audio", icon: Mic },
    { id: "text", label: "Text", icon: Type },
  ];

  return (
    <section className="relative py-24 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-[#0A1628] via-[#0F1F3A] to-[#0A1628]" />

      <div className="relative z-10 w-full max-w-4xl mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-300 text-sm mb-6">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
            </span>
            Live Issue Reporting System
          </div>
          <h2 className="text-5xl font-bold text-blue-100 mb-6">Report an Issue</h2>
          <p className="text-xl text-blue-200/70 max-w-2xl mx-auto">
            Help us improve your city. Report issues with blockchain-verified transparency and AI-powered categorization.
          </p>
        </motion.div>

        <div className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 overflow-hidden shadow-2xl">
          {/* Tabs */}
          <div className="flex border-b border-white/10">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex-1 flex items-center justify-center gap-2 py-4 text-sm font-medium transition-colors relative ${activeTab === tab.id ? "text-blue-100 bg-white/5" : "text-blue-200/50 hover:text-blue-100 hover:bg-white/5"
                  }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
                {activeTab === tab.id && (
                  <motion.div
                    layoutId="activeTab"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-500"
                  />
                )}
              </button>
            ))}
          </div>

          <div className="p-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                className="space-y-6"
              >
                {/* Media Upload Area (for non-text tabs) */}
                {activeTab !== "text" && (
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={handleDragOver}
                    onDrop={handleDrop}
                    className={`relative border-2 border-dashed rounded-xl p-8 transition-colors cursor-pointer flex flex-col items-center justify-center min-h-[200px] ${file ? "border-green-500/50 bg-green-500/5" : "border-white/10 hover:border-blue-500/50 hover:bg-blue-500/5"
                      }`}
                  >
                    <input
                      type="file"
                      ref={fileInputRef}
                      className="hidden"
                      accept={activeTab === 'photo' ? 'image/*' : activeTab === 'video' ? 'video/*' : 'audio/*'}
                      onChange={handleFileChange}
                    />

                    {file && activeTab === "photo" && previewUrl ? (
                      <div className="relative w-full h-full flex justify-center">
                        <img src={previewUrl} alt="Preview" className="max-h-[300px] rounded-lg object-contain" />
                        <button
                          onClick={(e) => { e.stopPropagation(); clearFile(); }}
                          className="absolute top-2 right-2 p-1 bg-black/60 rounded-full text-white hover:bg-red-500 transition-colors"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : file ? (
                      <div className="flex flex-col items-center">
                        <CheckCircle2 className="w-12 h-12 text-green-500 mb-2" />
                        <p className="text-green-200 font-medium">{file.name}</p>
                        <p className="text-green-200/50 text-sm">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                        <button
                          onClick={(e) => { e.stopPropagation(); clearFile(); }}
                          className="mt-4 px-3 py-1 bg-red-500/20 text-red-200 rounded-lg hover:bg-red-500/30 transition-colors text-sm"
                        >
                          Remove
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="w-16 h-16 rounded-full bg-blue-500/10 flex items-center justify-center mb-4">
                          <Upload className="w-8 h-8 text-blue-400" />
                        </div>
                        <p className="text-blue-100 font-medium mb-1">Click to upload or drag and drop</p>
                        <p className="text-blue-200/50 text-sm">
                          {activeTab === 'photo' ? 'Support for JPG, PNG' : activeTab === 'video' ? 'Support for MP4, MOV' : 'Support for MP3, WAV'}
                        </p>
                      </>
                    )}
                  </div>
                )}

                {/* Live recording controls for Audio tab */}
                {activeTab === "audio" && (
                  <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className={`w-3 h-3 rounded-full ${isRecording ? "bg-red-500 animate-pulse" : "bg-green-400"}`} />
                      <div className="text-sm text-blue-100">
                        {isRecording ? "Recording... click Stop to finish." : "Record live audio or upload an existing file."}
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant={isRecording ? "outline" : "default"}
                      onClick={isRecording ? handleStopRecording : handleStartRecording}
                      className={isRecording ? "border-red-400 text-red-200" : "bg-blue-600"}
                    >
                      {isRecording ? "Stop" : "Record"}
                    </Button>
                  </div>
                )}

                {/* Description Input */}
                <div className="space-y-2">
                  <Label htmlFor="description" className="text-blue-200">Description</Label>
                  <Textarea
                    id="description"
                    placeholder="Describe the issue in detail..."
                    className="min-h-[120px] bg-white/5 border-white/10 text-blue-100 placeholder:text-blue-200/30 focus:border-blue-500/50 resize-none"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </div>

                {/* Location Input */}
                <div className="space-y-2">
                  <Label htmlFor="location" className="text-blue-200">Location (Optional)</Label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-blue-400" />
                    <Input
                      id="location"
                      placeholder="Enter address or landmark"
                      className="pl-10 bg-white/5 border-white/10 text-blue-100 placeholder:text-blue-200/30 focus:border-blue-500/50"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                    />
                  </div>
                </div>

                {/* Error & Success Messages */}
                <AnimatePresence>
                  {submitStatus === "error" && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 flex items-center gap-3 text-red-200"
                    >
                      <AlertCircle className="w-5 h-5 flex-shrink-0" />
                      <p>{errorMessage}</p>
                    </motion.div>
                  )}
                  {detectionSuggestion && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-4 flex items-start gap-3 text-amber-200"
                    >
                      <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <p className="font-medium mb-1">Detection Accuracy Tip</p>
                        <p className="text-sm">{detectionSuggestion}</p>
                      </div>
                    </motion.div>
                  )}
                  {submitStatus === "success" && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="bg-green-500/10 border border-green-500/30 rounded-lg p-4 flex items-center gap-3 text-green-200"
                    >
                      <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
                      <p>{successMessage || "Issue reported successfully! It has been added to the blockchain ledger."}</p>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Submit Button */}
                <Button
                  onClick={handleSubmit}
                  disabled={isSubmitting || !!issueId}
                  className="w-full h-12 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white shadow-lg shadow-blue-500/30 font-medium text-lg"
                >
                  {isSubmitting ? (
                    <span className="flex items-center gap-2">
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Processing AI Analysis...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <Send className="w-5 h-5" />
                      Submit Report
                    </span>
                  )}
                </Button>

                {/* Email review & send step */}
                {issueId && (
                  <div className="mt-8 space-y-4 border-t border-white/10 pt-6">
                    <h3 className="text-lg font-semibold text-blue-100 flex items-center gap-2">
                      <Send className="w-4 h-4" />
                      Review & verify email before sending
                    </h3>
                    <p className="text-sm text-blue-200/70">
                      We've auto-generated an official email and recipient based on your issue. Please review, edit if needed, and verify all details before forwarding to the department.
                    </p>

                    <div className="space-y-2">
                      <Label htmlFor="email-target" className="text-blue-200">
                        Recipient (Department & email) <span className="text-xs text-blue-300/60">(auto-generated, editable)</span>
                      </Label>
                      <Input
                        id="email-target"
                        type="text"
                        value={emailTarget}
                        onChange={(e) => setEmailTarget(e.target.value)}
                        className="bg-white/5 border-white/10 text-blue-100 placeholder:text-blue-200/30 focus:border-blue-500/50"
                        placeholder="e.g. Sanitation Department – sanitation@gov.in"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="email-location" className="text-blue-200">
                        Location in email <span className="text-xs text-blue-300/60">(auto-generated, editable)</span>
                      </Label>
                      <Input
                        id="email-location"
                        value={emailLocation}
                        onChange={(e) => setEmailLocation(e.target.value)}
                        className="bg-white/5 border-white/10 text-blue-100 placeholder:text-blue-200/30 focus:border-blue-500/50"
                        placeholder="Location will be auto-filled..."
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="email-body" className="text-blue-200">
                        Email body <span className="text-xs text-blue-300/60">(auto-generated, editable)</span>
                      </Label>
                      <Textarea
                        id="email-body"
                        value={generatedEmail}
                        onChange={(e) => setGeneratedEmail(e.target.value)}
                        className="min-h-[200px] bg-white/5 border-white/10 text-blue-100 placeholder:text-blue-200/30 focus:border-blue-500/50 resize-none"
                        placeholder="Email body will be auto-generated..."
                      />
                    </div>

                    <div className="flex items-center justify-between gap-4">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          // Allow starting a fresh report
                          resetEmailFlow();
                          setSubmitStatus("idle");
                          setDescription("");
                          setLocation("");
                          clearFile();
                        }}
                        className="border-blue-300/50 text-blue-100"
                      >
                        Start New Report
                      </Button>

                      <Button
                        type="button"
                        onClick={async () => {
                          if (!issueId) return;
                          try {
                            setIsSendingEmail(true);
                            await finalizePostAPI(issueId, generatedEmail, emailTarget, emailLocation);
                            setErrorMessage("");
                            setSuccessMessage("Issue submitted and the complaint has been forwarded to the respective department.");
                            setSubmitStatus("success");
                            // Reset everything after successful send
                            resetEmailFlow();
                            setDescription("");
                            setLocation("");
                            clearFile();
                          } catch (err: any) {
                            console.error("Failed to send complaint email", err);
                            let errorMsg = "Failed to send complaint email. Please try again.";
                            try {
                              const d = err?.message ?? err?.detail ?? err?.error;
                              if (typeof d === 'string') errorMsg = d;
                              else if (Array.isArray(d)) errorMsg = d.map((x: any) => x?.msg ?? x?.message ?? (typeof x === 'string' ? x : '')).filter(Boolean).join('. ') || errorMsg;
                              else if (d && typeof d === 'object') errorMsg = (d as any).msg ?? (d as any).message ?? errorMsg;
                              else if (typeof err === 'string') errorMsg = err;
                              if (errorMsg.includes('[object Object]')) errorMsg = "Failed to send complaint email. Please try again.";
                            } catch {
                              errorMsg = "An unexpected error occurred. Please try again.";
                            }
                            setErrorMessage(errorMsg);
                            setSubmitStatus("error");
                          } finally {
                            setIsSendingEmail(false);
                          }
                        }}
                        disabled={isSendingEmail}
                        className="bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-700 hover:to-emerald-700 text-white"
                      >
                        {isSendingEmail ? (
                          <span className="flex items-center gap-2">
                            <Loader2 className="w-5 h-5 animate-spin" />
                            Sending email...
                          </span>
                        ) : (
                          <span className="flex items-center gap-2">
                            <Send className="w-5 h-5" />
                            Send Complaint Email
                          </span>
                        )}
                      </Button>
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}