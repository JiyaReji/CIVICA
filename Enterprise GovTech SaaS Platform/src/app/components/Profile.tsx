import { useState, useRef } from "react";
import { motion } from "motion/react";
import { User as UserIcon, Mail, Phone, MapPin, Shield, Lock, Camera, Loader2 } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Switch } from "./ui/switch";
import { updateProfileAPI, uploadProfilePictureAPI } from "../../services/api";

export function Profile() {
  const { user, logout, refreshProfile } = useAuth();
  const [fullName, setFullName] = useState(user?.full_name || "");
  const [phoneNumber, setPhoneNumber] = useState(user?.phone_number || "");
  const [city, setCity] = useState(user?.city || "");
  const [privacyAnonymous, setPrivacyAnonymous] = useState(!!user?.privacy_anonymous);
  const [privacyShowName, setPrivacyShowName] = useState(
    user?.privacy_show_name !== undefined ? user.privacy_show_name : true
  );
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!user) return null;

  const handleSaveProfile = async () => {
    try {
      setIsSaving(true);
      await updateProfileAPI({
        full_name: fullName,
        phone_number: phoneNumber,
        city,
        privacy_anonymous: privacyAnonymous,
        privacy_show_name: privacyShowName,
      });
      await refreshProfile();
    } catch (err) {
      console.error("Failed to update profile", err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleProfileImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || !e.target.files[0]) return;
    const file = e.target.files[0];
    try {
      setIsUploadingImage(true);
      await uploadProfilePictureAPI(file);
      await refreshProfile();
    } catch (err) {
      console.error("Failed to upload profile picture", err);
    } finally {
      setIsUploadingImage(false);
      e.target.value = "";
    }
  };

  const avatarContent = () => {
    if (user.profile_image_url) {
      return (
        <img
          src={user.profile_image_url}
          alt={user.full_name || user.username}
          className="w-full h-full rounded-xl object-cover"
        />
      );
    }
    return (
      <div className="w-full h-full rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center text-4xl font-bold text-white">
        {user.full_name ? user.full_name.charAt(0) : user.username.charAt(0)}
      </div>
    );
  };

  return (
    <section className="relative py-24 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-[#0A1628] via-[#0F1F3A] to-[#0A1628]" />

      <div className="relative z-10 w-full max-w-4xl mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 overflow-hidden shadow-2xl"
        >
          {/* Header */}
          <div className="relative h-48 bg-gradient-to-r from-blue-600 to-indigo-600">
            <div className="absolute -bottom-16 left-8 flex items-end gap-6">
              <div className="relative w-32 h-32 rounded-2xl bg-[#0A1628] p-2 border-4 border-[#0A1628]">
                <div className="w-full h-full rounded-xl overflow-hidden bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
                  {avatarContent()}
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute -bottom-2 -right-2 w-9 h-9 rounded-full bg-blue-600 flex items-center justify-center border-2 border-[#0A1628] text-white hover:bg-blue-700 transition-colors"
                >
                  {isUploadingImage ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Camera className="w-4 h-4" />
                  )}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleProfileImageChange}
                />
              </div>
              <div className="pb-4">
                <h1 className="text-3xl font-bold text-white">{user.full_name || user.username}</h1>
                <p className="text-blue-100/80">@{user.username}</p>
              </div>
            </div>
            <div className="absolute top-4 right-4">
              <Button
                onClick={logout}
                className="bg-white/10 hover:bg-white/20 text-white border border-white/20"
              >
                Sign Out
              </Button>
            </div>
          </div>

          <div className="mt-24 p-8 space-y-10">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Contact Info */}
              <div className="space-y-6">
                <h3 className="text-xl font-bold text-blue-100 border-b border-white/10 pb-2">
                  Contact Information
                </h3>

                <div className="space-y-4">
                  <div className="flex items-center gap-3 text-blue-200">
                    <Mail className="w-5 h-5 text-blue-400" />
                    <div>
                      <div className="text-xs text-blue-200/50">Email Address</div>
                      <div>{user.email}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 text-blue-200">
                    <UserIcon className="w-5 h-5 text-blue-400" />
                    <div className="w-full">
                      <div className="text-xs text-blue-200/50">Full Name</div>
                      <Input
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="mt-1 bg-white/5 border-white/10 text-blue-100 placeholder:text-blue-200/30 focus:border-blue-500/50"
                        placeholder="Your full name"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-3 text-blue-200">
                    <Phone className="w-5 h-5 text-blue-400" />
                    <div className="w-full">
                      <div className="text-xs text-blue-200/50">Phone Number</div>
                      <Input
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        className="mt-1 bg-white/5 border-white/10 text-blue-100 placeholder:text-blue-200/30 focus:border-blue-500/50"
                        placeholder="Add phone number"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-3 text-blue-200">
                    <MapPin className="w-5 h-5 text-blue-400" />
                    <div className="w-full">
                      <div className="text-xs text-blue-200/50">City</div>
                      <Input
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="mt-1 bg-white/5 border-white/10 text-blue-100 placeholder:text-blue-200/30 focus:border-blue-500/50"
                        placeholder="Your city"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Security & Identity */}
              <div className="space-y-6">
                <h3 className="text-xl font-bold text-blue-100 border-b border-white/10 pb-2">
                  Security & Identity
                </h3>

                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <Shield className="w-5 h-5 text-green-400 mt-1" />
                    <div>
                      <div className="text-blue-100 font-medium">Account Status</div>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-green-400 text-sm flex items-center gap-1">
                          ● Active
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <Lock className="w-5 h-5 text-blue-400 mt-1" />
                    <div className="w-full">
                      <div className="text-blue-100 font-medium">Privacy Settings</div>
                      <div className="mt-3 space-y-3">
                        <div className="flex items-center justify-between gap-4">
                          <div className="text-sm text-blue-200/80">
                            Anonymous Reporting
                            <div className="text-xs text-blue-200/60">
                              Hide your name on public complaints.
                            </div>
                          </div>
                          <Switch
                            checked={privacyAnonymous}
                            onCheckedChange={(checked) => setPrivacyAnonymous(!!checked)}
                          />
                        </div>
                        <div className="flex items-center justify-between gap-4">
                          <div className="text-sm text-blue-200/80">
                            Public Profile Visible
                            <div className="text-xs text-blue-200/60">
                              Allow others to see your name when not anonymous.
                            </div>
                          </div>
                          <Switch
                            checked={privacyShowName}
                            onCheckedChange={(checked) => setPrivacyShowName(!!checked)}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <Button
                type="button"
                onClick={handleSaveProfile}
                disabled={isSaving}
                className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white"
              >
                {isSaving ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Saving changes...
                  </span>
                ) : (
                  "Save Profile"
                )}
              </Button>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
