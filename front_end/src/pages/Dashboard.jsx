import React, { useState, useEffect } from 'react';
import { PlusCircle, Image as ImageIcon, MapPin, Search, Filter, ThumbsUp, ThumbsDown, MessageSquare, Share2, MoreHorizontal, User, Shield, AlertCircle, Mic, MicOff, FileText, CheckCircle2, Circle, TrendingUp, CheckCircle, Award, Sparkles, Star, Video, Volume2, Camera } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import ImpactStatCard from '../components/ImpactStatCard';
import { SkeletonPostCard } from '../components/SkeletonLoader';
import { API_ENDPOINTS } from '../services/api';

// Leaflet Imports
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default marker icon in Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Component to handle map centering
const ChangeView = ({ center, zoom }) => {
    const map = useMap();
    useEffect(() => {
        if (center) {
            map.setView(center, zoom);
        }
    }, [center, zoom, map]);
    return null;
};

const TypeButton = ({ label, active }) => (
    <button style={{
        flex: 1, padding: '10px', borderRadius: '10px', fontSize: '14px', cursor: 'pointer',
        border: active ? '2px solid var(--primary-blue)' : '2px solid var(--gray-medium)',
        background: active ? 'var(--light-blue)' : 'white',
        color: active ? 'var(--primary-blue)' : 'var(--text-dark)',
        fontWeight: active ? 600 : 400
    }}>
        {label}
    </button>
);

const StatItem = ({ label, value, icon }) => (
    <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: 'var(--space-4) 0',
        borderBottom: '1px solid var(--gray-200)',
        transition: 'all var(--transition-fast)'
    }}
        onMouseEnter={(e) => e.currentTarget.style.background = 'var(--gray-50)'}
        onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
    >
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
            <div style={{
                width: '36px',
                height: '36px',
                borderRadius: 'var(--radius-lg)',
                background: 'var(--primary-blue-light)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--primary-blue)'
            }}>{icon}</div>
            <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-medium)', color: 'var(--text-secondary)' }}>{label}</span>
        </div>
        <span style={{ fontWeight: 'var(--font-weight-semibold)', color: 'var(--primary-blue)', fontSize: 'var(--font-size-base)' }}>{value}</span>
    </div>
);

const ErrorBanner = ({ message, onClear }) => {
    if (!message) return null;
    return (
        <div style={{
            background: '#fff5f5', border: '1px solid #ffc9c9', borderRadius: '12px',
            padding: '15px 20px', marginBottom: '20px', display: 'flex', gap: '15px',
            alignItems: 'flex-start', boxShadow: '0 4px 12px rgba(255, 75, 75, 0.1)',
            animation: 'slideDown 0.3s ease-out'
        }}>
            <AlertCircle size={20} color="#ff4b4b" style={{ marginTop: '2px', flexShrink: 0 }} />
            <div style={{ flex: 1 }}>
                <h4 style={{ color: '#ff4b4b', fontSize: '14px', fontWeight: 600, marginBottom: '4px' }}>Submission Rejected</h4>
                <p style={{ color: '#862e2e', fontSize: '13px', lineHeight: '1.5' }}>{message}</p>
            </div>
            <button
                onClick={onClear}
                style={{ background: 'none', border: 'none', color: '#ff4b4b', cursor: 'pointer', padding: '4px', display: 'flex' }}
            >
                <PlusCircle size={18} style={{ transform: 'rotate(45deg)' }} />
            </button>
        </div>
    );
};

import PostCard, { getStatusBadgeStyle } from '../components/PostCard';

const Dashboard = () => {
    const [postText, setPostText] = useState('');
    const [location, setLocation] = useState('');
    const [postType, setPostType] = useState('Text');
    const [detectedIssueType, setDetectedIssueType] = useState('');
    const [detectedConfidence, setDetectedConfidence] = useState(0);
    const [selectedFile, setSelectedFile] = useState(null);
    const [filePreview, setFilePreview] = useState(null);
    const [locationManualEntry, setLocationManualEntry] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [feed, setFeed] = useState([]);
    const [loadingFeed, setLoadingFeed] = useState(true);
    const [submissionError, setSubmissionError] = useState(null);
    const [isAnonymous, setIsAnonymous] = useState(false);

    // Auth and User Stats
    const { user: authUser, updateUser } = useAuth();

    // Review Modal State
    const [showReview, setShowReview] = useState(false);
    const [editedEmail, setEditedEmail] = useState('');
    const [targetEmail, setTargetEmail] = useState('authority@gov.in');
    const [currentIssueId, setCurrentIssueId] = useState(null);
    const [isFinalizing, setIsFinalizing] = useState(false);
    const [detectedLocation, setDetectedLocation] = useState(null);
    const [originalTranscription, setOriginalTranscription] = useState('');
    const [showLocationPrompt, setShowLocationPrompt] = useState(false);
    const [pendingDescription, setPendingDescription] = useState('');
    const [detectedCoordinates, setDetectedCoordinates] = useState(null);

    // Audio Recording State
    const [isRecording, setIsRecording] = useState(false);
    const [mediaRecorder, setMediaRecorder] = useState(null);
    const [audioChunks, setAudioChunks] = useState([]);
    const [recordedAudioUrl, setRecordedAudioUrl] = useState(null);
    const [showTypeSelect, setShowTypeSelect] = useState(false);

    const fileInputRef = React.useRef(null);

    React.useEffect(() => {
        fetchFeed();

        // Refresh user stats on dashboard mount
        const refreshUserStats = async () => {
            if (authUser?.token) {
                try {
                    const response = await fetch('/api/auth/me', {
                        headers: {
                            'Authorization': `Bearer ${authUser.token}`
                        }
                    });
                    if (response.ok) {
                        const data = await response.json();
                        updateUser(data);
                    }
                } catch (err) {
                    console.error('Failed to refresh user stats:', err);
                }
            }
        };
        refreshUserStats();
    }, []);

    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const recorder = new MediaRecorder(stream);
            let chunks = [];

            recorder.ondataavailable = (e) => {
                if (e.data.size > 0) chunks.push(e.data);
            };

            recorder.onstop = () => {
                const mimeType = recorder.mimeType || 'audio/webm';
                const blob = new Blob(chunks, { type: mimeType });
                const url = URL.createObjectURL(blob);
                setRecordedAudioUrl(url);

                // Use correct extension based on mimeType
                let extension = 'webm';
                if (mimeType.includes('wav')) extension = 'wav';
                else if (mimeType.includes('ogg')) extension = 'ogg';
                else if (mimeType.includes('mp4')) extension = 'm4a';

                const file = new File([blob], `recorded_audio.${extension}`, { type: mimeType });
                setSelectedFile(file);
                setPostType('Audio');
            };

            recorder.start();
            setMediaRecorder(recorder);
            setIsRecording(true);
            setAudioChunks([]);
        } catch (err) {
            alert("Microphone access denied or not available.");
            console.error(err);
        }
    };

    const resetReportState = () => {
        setPostText('');
        setLocation('');
        setSelectedFile(null);
        setFilePreview(null);
        setRecordedAudioUrl(null);
        setCurrentIssueId(null);
        setDetectedIssueType('');
        setDetectedConfidence(0);
        setLocationManualEntry('');
        setEditedEmail('');
        setTargetEmail('authority@gov.in');
        setDetectedLocation(null);
        setOriginalTranscription('');
        setShowLocationPrompt(false);
        setShowReview(false);
        setPendingDescription('');
        setSubmissionError(null);
        setShowTypeSelect(false);
        setDetectedCoordinates(null);
        setIsAnonymous(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const stopRecording = () => {
        if (mediaRecorder) {
            mediaRecorder.stop();
            mediaRecorder.stream.getTracks().forEach(track => track.stop());
            setIsRecording(false);
        }
    };

    const fetchFeed = async () => {
        try {
            const response = await fetch('/api/posts/');
            const data = await response.json();
            if (Array.isArray(data)) {
                setFeed(data);
            }
        } catch (err) {
            console.error('Failed to fetch feed:', err);
        } finally {
            setLoadingFeed(false);
        }
    };

    const handleFileChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            setSelectedFile(file);
            if (file.type.startsWith('video/')) {
                // For video files, use object URL (FileReader result is too large for <video> src)
                setFilePreview(URL.createObjectURL(file));
            } else {
                const reader = new FileReader();
                reader.onloadend = () => {
                    setFilePreview(reader.result);
                };
                reader.readAsDataURL(file);
            }
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!postText && !selectedFile) {
            alert('Please provide a description or an image.');
            return;
        }

        setIsSubmitting(true);
        const formData = new FormData();
        formData.append('description', postText);
        formData.append('location_manual', location);
        if (selectedFile) {
            formData.append('file', selectedFile);
        }

        // Use actual username from auth context
        formData.append('username', authUser?.username || 'anonymous');

        try {
            const response = await fetch('/api/posts/create', {
                method: 'POST',
                body: formData,
            });

            const data = await response.json();
            if (response.ok) {
                // Open review modal instead of just finishing
                setCurrentIssueId(data.issue_id);
                setOriginalTranscription(data.analysis?.original_text || '');
                setDetectedIssueType(data.issue_type || "General Issue");
                setDetectedConfidence(data.confidence || 0.5);
                setPendingDescription(postText);

                if (data.status === 'needs_location') {
                    setDetectedLocation(null);
                    setShowLocationPrompt(true);
                } else {
                    // Success case - pre-fill from create_post response
                    setDetectedLocation(data.final_location);
                    setLocationManualEntry(data.final_location || location);
                    setEditedEmail(data.generated_complaint || '');
                    setTargetEmail(data.department_display || data.authority_email || 'General Authority – authority@gov.in');

                    // Set coordinates for the map
                    if (data.latitude && data.longitude) {
                        setDetectedCoordinates({ lat: data.latitude, lng: data.longitude });
                    }

                    setShowLocationPrompt(true);
                }
            } else {
                const detail = data.detail;
                const message = data.message;
                let errorMessage = 'Failed to create report';

                if (typeof message === 'string') {
                    errorMessage = message;
                } else if (typeof detail === 'string') {
                    errorMessage = detail;
                } else if (typeof detail === 'object' && detail !== null) {
                    errorMessage = detail.message || JSON.stringify(detail);
                }

                setSubmissionError(errorMessage);
                // Scroll to error
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }
        } catch (err) {
            console.error('Detailed error creating report:', err);
            setSubmissionError(`Could not connect to the server. ${err.message || ''}`);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleCancelReport = async () => {
        if (!currentIssueId) {
            setShowLocationPrompt(false);
            setShowReview(false);
            return;
        }

        try {
            const response = await fetch(`/api/posts/${currentIssueId}`, {
                method: 'DELETE'
            });
            if (response.ok) {
                console.log('Post deleted successfully');
            }
        } catch (err) {
            console.error('Failed to delete cancelled post:', err);
        } finally {
            console.log('Cleaning up report state after cancel');
            resetReportState();
        }
    };

    const geocodeAddress = async (address) => {
        // 1. Try Nominatim (OpenStreetMap) first
        try {
            const query = address.includes(',') ? address : `${address}, Kerala, India`;
            console.log('Attempting Nominatim geocoding for:', query);
            const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=1`, {
                headers: { 'User-Agent': 'Civica-App/1.0' }
            });
            const data = await response.json();

            if (data && data.length > 0) {
                console.log('Nominatim success:', data[0]);
                return {
                    lat: parseFloat(data[0].lat),
                    lng: parseFloat(data[0].lon),
                    source: 'osm'
                };
            }
        } catch (err) {
            console.warn('Nominatim geocoding failed, falling back to Google:', err);
        }

        // 2. Fallback to Google Geocoder (original code)
        return new Promise((resolve) => {
            if (!window.google || !window.google.maps || !window.google.maps.Geocoder) {
                console.warn('Google Maps API not available for fallback');
                resolve(null);
                return;
            }
            const geocoder = new window.google.maps.Geocoder();
            geocoder.geocode({ address: address }, (results, status) => {
                if (status === 'OK' && results[0]) {
                    const { lat, lng } = results[0].geometry.location;
                    console.log('Google fallback success:', results[0].geometry.location);
                    resolve({ lat: lat(), lng: lng(), source: 'google' });
                } else {
                    console.error('Google geocoding also failed:', status);
                    resolve(null);
                }
            });
        });
    };

    const handleGenerateReport = async () => {
        if (!locationManualEntry) {
            alert('Please provide a location.');
            return;
        }

        setIsFinalizing(true);

        // Geocode before sending
        const coords = await geocodeAddress(locationManualEntry);
        if (coords) {
            setDetectedCoordinates(coords);
        }

        const formData = new FormData();
        formData.append('location', locationManualEntry);
        formData.append('description', pendingDescription);
        formData.append('issue_type', detectedIssueType);
        if (coords) {
            formData.append('latitude', coords.lat);
            formData.append('longitude', coords.lng);
        }

        try {
            const response = await fetch(`/api/posts/${currentIssueId}/generate_report`, {
                method: 'POST',
                body: formData,
            });

            const data = await response.json();
            if (response.ok) {
                setEditedEmail(data.generated_complaint || '');
                setTargetEmail(data.department_display || data.authority_email || 'General Authority – authority@gov.in');
                setShowLocationPrompt(false);
                setShowReview(true);
            } else {
                alert(data.detail || 'Failed to generate report');
            }
        } catch (err) {
            console.error('Error generating report:', err);
            alert('Could not connect to the server.');
        } finally {
            setIsFinalizing(false);
        }
    };

    const handleFinalize = async () => {
        if (!targetEmail) {
            alert('Please provide an authority email.');
            return;
        }

        setIsFinalizing(true);

        // Geocode before finalization to ensure accuracy
        const coords = await geocodeAddress(locationManualEntry);

        const formData = new FormData();
        formData.append('edited_email', editedEmail ?? '');
        formData.append('target_email', targetEmail ?? '');
        formData.append('location_manual', locationManualEntry ?? '');
        formData.append('is_anonymous', isAnonymous ? "true" : "false");
        if (coords) {
            formData.append('latitude', coords.lat);
            formData.append('longitude', coords.lng);
        }

        try {
            const response = await fetch(`/api/posts/${currentIssueId}/finalize`, {
                method: 'POST',
                body: formData,
            });

            if (response.ok) {
                alert('Issue submitted and the complaint has been forwarded to the respective department.');
                resetReportState();
                fetchFeed();
            } else {
                const data = await response.json().catch(() => ({}));
                const detail = data?.detail;
                const msg = Array.isArray(detail) ? detail.map(d => d?.msg ?? d?.message ?? '').filter(Boolean).join('. ') : (typeof detail === 'string' ? detail : 'Failed to finalize report');
                alert(msg || 'Failed to finalize report');
            }
        } catch (err) {
            console.error('Error finalizing report:', err);
            const msg = err?.message ?? err?.detail;
            const errStr = Array.isArray(msg) ? msg.map(m => m?.msg ?? m?.message ?? m).filter(Boolean).join('. ') : (typeof msg === 'string' ? msg : 'Could not connect to the server.');
            alert(errStr.includes('[object') ? 'Could not connect to the server.' : errStr);
        } finally {
            setIsFinalizing(false);
        }
    };

    // Calculate user stats from authUser
    const userStats = {
        issuesReported: authUser?.issues_count || 0,
        issuesResolved: authUser?.resolved_count || 0,
        communityImpact: (authUser?.stars || 0) * 10,
        verificationAccuracy: 95,
        stars: authUser?.stars || 0,
        isCouponEligible: authUser?.is_coupon_eligible || false
    };

    const getGreeting = () => {
        const hour = new Date().getHours();
        if (hour < 12) return 'Good morning';
        if (hour < 18) return 'Good afternoon';
        return 'Good evening';
    };

    return (
        <div style={{ background: 'var(--gray-50)', minHeight: '100vh', paddingBottom: 'var(--space-8)' }}>
            <div className="container" style={{ paddingTop: 'var(--space-8)' }}>
                {/* Personalized Greeting Section */}
                {authUser && (
                    <div style={{ marginBottom: 'var(--space-8)', animation: 'fadeIn var(--transition-base) ease-out' }}>
                        <div className="card" style={{
                            padding: 'var(--space-8)',
                            background: 'linear-gradient(135deg, var(--primary-blue) 0%, var(--accent-blue) 100%)',
                            color: 'var(--white)',
                            borderRadius: 'var(--radius-xl)',
                            boxShadow: 'var(--shadow-lg)',
                            marginBottom: 'var(--space-6)'
                        }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 'var(--space-4)' }}>
                                <div style={{ flex: 1, minWidth: '300px' }}>
                                    <h1 style={{
                                        fontSize: 'var(--font-size-4xl)',
                                        fontWeight: 'var(--font-weight-bold)',
                                        marginBottom: 'var(--space-2)',
                                        color: 'var(--white)'
                                    }}>
                                        {getGreeting()}, {authUser.full_name?.split(' ')[0] || authUser.username?.split(' ')[0] || 'Citizen'}! 👋
                                    </h1>
                                    <p style={{
                                        fontSize: 'var(--font-size-lg)',
                                        color: 'rgba(255, 255, 255, 0.9)',
                                        marginBottom: 'var(--space-4)'
                                    }}>
                                        Welcome back to your civic impact dashboard
                                    </p>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                                        <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
                                            <Shield size={18} style={{ opacity: 0.9 }} />
                                            <span style={{ fontSize: 'var(--font-size-sm)', opacity: 0.9 }}>
                                                Your identity is protected • Your voice makes a difference
                                            </span>
                                        </div>

                                        {userStats.isCouponEligible && (
                                            <div style={{
                                                background: 'rgba(255, 255, 255, 0.2)',
                                                padding: 'var(--space-3) var(--space-4)',
                                                borderRadius: 'var(--radius-lg)',
                                                border: '1px solid rgba(255, 255, 255, 0.4)',
                                                display: 'inline-flex',
                                                alignItems: 'center',
                                                gap: 'var(--space-2)',
                                                color: 'white',
                                                width: 'fit-content'
                                            }}>
                                                <Award size={20} color="#ffd700" />
                                                <span style={{ fontWeight: 700 }}>🎉 You are eligible for the coupon claim!</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <div style={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: 'var(--space-3)'
                                }}>
                                    <div style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 'var(--space-3)',
                                        background: 'rgba(255, 255, 255, 0.15)',
                                        padding: 'var(--space-3) var(--space-5)',
                                        borderRadius: 'var(--radius-lg)',
                                        backdropFilter: 'blur(10px)'
                                    }}>
                                        <Star size={20} color="#ffd700" fill="#ffd700" />
                                        <div>
                                            <div style={{ fontSize: 'var(--font-size-xs)', opacity: 0.8 }}>Impact Stars</div>
                                            <div style={{ fontSize: 'var(--font-size-xl)', fontWeight: 'var(--font-weight-bold)' }}>
                                                {userStats.stars}
                                            </div>
                                        </div>
                                    </div>
                                    <div style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 'var(--space-3)',
                                        background: 'rgba(255, 255, 255, 0.15)',
                                        padding: 'var(--space-3) var(--space-5)',
                                        borderRadius: 'var(--radius-lg)',
                                        backdropFilter: 'blur(10px)'
                                    }}>
                                        <Sparkles size={20} />
                                        <div>
                                            <div style={{ fontSize: 'var(--font-size-xs)', opacity: 0.8 }}>Civic Points</div>
                                            <div style={{ fontSize: 'var(--font-size-xl)', fontWeight: 'var(--font-weight-bold)' }}>
                                                {userStats.communityImpact}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Impact Stats Grid */}
                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                            gap: 'var(--space-4)',
                            marginBottom: 'var(--space-8)'
                        }}>
                            <ImpactStatCard
                                icon={<FileText size={24} />}
                                label="Issues Reported"
                                value={userStats.issuesReported}
                                subtext="This month"
                                color="var(--primary-blue)"
                            />
                            <ImpactStatCard
                                icon={<CheckCircle size={24} />}
                                label="Issues Resolved"
                                value={userStats.issuesResolved}
                                subtext={`${Math.round((userStats.issuesResolved / userStats.issuesReported) * 100)}% success rate`}
                                color="var(--severity-success)"
                            />
                            <ImpactStatCard
                                icon={<TrendingUp size={24} />}
                                label="Community Impact"
                                value={`${userStats.communityImpact}k`}
                                subtext="Total points earned"
                                color="var(--severity-medium)"
                            />
                            <ImpactStatCard
                                icon={<Award size={24} />}
                                label="Verification Accuracy"
                                value={`${userStats.verificationAccuracy}%`}
                                subtext="Report quality score"
                                color="var(--accent-blue)"
                            />
                        </div>
                    </div>
                )}

                <div style={{ display: 'flex', gap: 'var(--space-6)', position: 'relative' }}>
                    {/* Sidebar - Create Report */}

                    {/* Location Prompt Modal */}
                    {showLocationPrompt && (
                        <div style={{
                            position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
                            background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center',
                            justifyContent: 'center', zIndex: 1100, padding: '20px'
                        }}>
                            <div style={{
                                background: 'white', borderRadius: '15px', padding: '30px',
                                maxWidth: '500px', width: '100%', boxShadow: '0 10px 25px rgba(0,0,0,0.2)'
                            }}>
                                <h2 style={{ marginBottom: '15px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                                    <CheckCircle2 color="var(--primary-blue)" /> Confirm Details
                                </h2>
                                <p style={{ marginBottom: '20px', color: 'var(--text-light)' }}>
                                    Please review the detected details before we generate the official report.
                                </p>

                                <div style={{ marginBottom: '20px', background: 'var(--light-blue)', padding: '15px', borderRadius: '10px' }}>
                                    <div style={{ marginBottom: '10px' }}>
                                        <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: 'var(--primary-blue)', marginBottom: '5px' }}>Detected Issue Type</label>

                                        {!showTypeSelect ? (
                                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'white', padding: '10px', borderRadius: '8px', border: '1px solid var(--primary-blue)' }}>
                                                <span style={{ fontWeight: 700, color: 'var(--primary-blue)', fontSize: '15px' }}>
                                                    {detectedIssueType || "Calculating..."}
                                                </span>
                                                <button
                                                    onClick={() => setShowTypeSelect(true)}
                                                    style={{ background: 'var(--primary-blue)', color: 'white', border: 'none', borderRadius: '4px', padding: '4px 8px', fontSize: '11px', cursor: 'pointer', fontWeight: 600 }}
                                                >
                                                    Change
                                                </button>
                                            </div>
                                        ) : (
                                            <select
                                                className="form-control"
                                                value={detectedIssueType}
                                                onChange={(e) => setDetectedIssueType(e.target.value)}
                                                style={{ width: '100%', borderRadius: '8px', padding: '8px', border: '1px solid var(--primary-blue)', fontWeight: 600 }}
                                            >
                                                <option value="">Select issue type</option>
                                                <option value="Pothole">Pothole</option>
                                                <option value="Road Crack">Road Crack</option>
                                                <option value="Damaged Road">Damaged Road</option>
                                                <option value="Pavement Issue">Pavement Issue</option>
                                                <option value="Waste Management">Garbage / Waste</option>
                                                <option value="Water Supply Issue">Water Leak / Supply</option>
                                                <option value="Drainage Issue">Drainage Blockage</option>
                                                <option value="Streetlight Issue">Streetlight Issue</option>
                                                <option value="Traffic Issue">Traffic Issue</option>
                                                <option value="Electrical Issue">Electrical Hazard</option>
                                                <option value="General Complaint">General Complaint</option>
                                            </select>
                                        )}
                                    </div>

                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                                        <span style={{ color: 'var(--text-dark)' }}>Confidence:</span>
                                        <span style={{ fontWeight: 600, color: 'var(--primary-blue)' }}>
                                            {detectedConfidence > 0.8 ? 'High' : detectedConfidence > 0.5 ? 'Medium' : 'Low'} ({Math.round(detectedConfidence * 100)}%)
                                        </span>
                                    </div>
                                </div>

                                {/* Integrated Map Section - Using Leaflet with Google Fallback */}
                                {(detectedCoordinates || locationManualEntry || detectedLocation) && (
                                    <div style={{ marginBottom: '20px', height: '200px', borderRadius: '12px', overflow: 'hidden', border: '1px solid var(--gray-300)', position: 'relative' }}>
                                        {detectedCoordinates ? (
                                            <MapContainer
                                                center={[detectedCoordinates.lat, detectedCoordinates.lng]}
                                                zoom={13}
                                                style={{ height: '100%', width: '100%' }}
                                                scrollWheelZoom={false}
                                            >
                                                <ChangeView center={[detectedCoordinates.lat, detectedCoordinates.lng]} zoom={13} />
                                                <TileLayer
                                                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                                                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                                />
                                                <Marker position={[detectedCoordinates.lat, detectedCoordinates.lng]}>
                                                    <Popup>
                                                        Detected Location: {locationManualEntry || detectedLocation}
                                                    </Popup>
                                                </Marker>
                                            </MapContainer>
                                        ) : (
                                            /* Fallback to Google Maps Iframe if coordinates not yet available */
                                            <iframe
                                                width="100%"
                                                height="100%"
                                                frameBorder="0"
                                                style={{ border: 0 }}
                                                src={`https://www.google.com/maps/embed/v1/place?key=${import.meta.env.VITE_GOOGLE_MAPS_API_KEY}&q=${encodeURIComponent(locationManualEntry || detectedLocation || "Kerala")}&zoom=15`}
                                                allowFullScreen
                                            ></iframe>
                                        )}
                                    </div>
                                )}

                                <label style={{ display: 'block', marginBottom: '8px', fontWeight: 600 }}>Location</label>

                                <div style={{ marginBottom: '25px', position: 'relative' }}>
                                    <MapPin size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-light)' }} />
                                    <input
                                        type="text"
                                        className="form-control"
                                        placeholder="Enter specific location (e.g. Street Name, Ward)..."
                                        style={{ paddingLeft: '40px', borderRadius: '10px', width: '100%' }}
                                        value={locationManualEntry}
                                        onChange={(e) => setLocationManualEntry(e.target.value)}
                                        autoFocus
                                    />
                                </div>

                                <div style={{ display: 'flex', gap: '15px', justifyContent: 'flex-end' }}>
                                    <button
                                        className="btn btn-outline"
                                        onClick={handleCancelReport}
                                        style={{ padding: '10px 20px' }}
                                    >
                                        Cancel
                                    </button>
                                    {editedEmail ? (
                                        <button
                                            className="btn btn-primary"
                                            onClick={() => {
                                                setShowLocationPrompt(false);
                                                setShowReview(true);
                                            }}
                                            disabled={!locationManualEntry}
                                            style={{ padding: '10px 30px', fontWeight: 600 }}
                                        >
                                            Review & Edit Email
                                        </button>
                                    ) : (
                                        <button
                                            className="btn btn-primary"
                                            onClick={handleGenerateReport}
                                            disabled={isFinalizing || !locationManualEntry}
                                            style={{ padding: '10px 30px', fontWeight: 600 }}
                                        >
                                            {isFinalizing ? 'Generating...' : 'Generate Email'}
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Review Modal Overlay */}
                    {showReview && (
                        <div style={{
                            position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
                            background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center',
                            justifyContent: 'center', zIndex: 1000, padding: '20px'
                        }}>
                            <div style={{
                                background: 'white', borderRadius: '15px', padding: '30px',
                                maxWidth: '700px', width: '100%', boxShadow: '0 10px 25px rgba(0,0,0,0.2)',
                                maxHeight: '90vh', overflowY: 'auto'
                            }}>
                                <h2 style={{ marginBottom: '15px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                                    <Shield color="var(--primary-blue)" /> Review & Verify Before Sending
                                </h2>
                                <p style={{ marginBottom: '15px', color: 'var(--text-light)', fontSize: '14px' }}>
                                    Please review and edit the recipient, location, and email body below. Your edits will be sent to the department.
                                </p>

                                {!detectedLocation && (
                                    <div style={{
                                        background: '#fff9db', padding: '12px', borderRadius: '8px',
                                        border: '1px solid #fab005', marginBottom: '20px', fontSize: '14px',
                                        display: 'flex', alignItems: 'center', gap: '10px'
                                    }}>
                                        <AlertCircle size={18} color="#f08c00" />
                                        <span>No GPS location found in image. Using your manual location entry.</span>
                                    </div>
                                )}

                                {originalTranscription && (
                                    <div style={{ marginBottom: '20px' }}>
                                        <label style={{ marginBottom: '8px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <FileText size={18} color="var(--primary-blue)" /> Original Transcription (Malayalam)
                                        </label>
                                        <div style={{
                                            background: 'var(--light-blue)', padding: '15px', borderRadius: '8px',
                                            fontSize: '15px', border: '1px solid var(--gray-medium)', lineHeight: '1.5'
                                        }}>
                                            {originalTranscription}
                                        </div>
                                    </div>
                                )}

                                <div style={{ marginBottom: '20px' }}>
                                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: 600 }}>Location (Important for resolution)</label>
                                    <div style={{ position: 'relative' }}>
                                        <MapPin size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-light)' }} />
                                        <input
                                            type="text"
                                            className="form-control"
                                            placeholder="Enter specific location..."
                                            style={{ paddingLeft: '40px', borderRadius: '8px', width: '100%', border: !locationManualEntry ? '2px solid #ff4b4b' : '1px solid var(--gray-medium)' }}
                                            value={locationManualEntry}
                                            onChange={(e) => setLocationManualEntry(e.target.value)}
                                        />
                                    </div>
                                    {!locationManualEntry && (
                                        <p style={{ color: '#ff4b4b', fontSize: '12px', marginTop: '5px' }}>* Location is strictly required for official reports.</p>
                                    )}
                                </div>

                                <div style={{ marginBottom: '20px' }}>
                                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: 600 }}>Recipient (Department & Email)</label>
                                    <input
                                        type="text"
                                        className="form-control"
                                        value={targetEmail}
                                        onChange={(e) => setTargetEmail(e.target.value)}
                                        placeholder="e.g. Sanitation Department – sanitation@gov.in"
                                        style={{ width: '100%', borderRadius: '8px' }}
                                    />
                                </div>

                                <div style={{ marginBottom: '20px' }}>
                                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: 600 }}>Email Body (You can edit this)</label>
                                    <textarea
                                        className="form-control"
                                        style={{ width: '100%', minHeight: '300px', borderRadius: '8px', fontSize: '14px', lineHeight: '1.6' }}
                                        value={editedEmail}
                                        onChange={(e) => setEditedEmail(e.target.value)}
                                    />
                                </div>

                                {/* Per-post Anonymity Toggle */}
                                <div style={{
                                    background: '#fff4e6',
                                    padding: '12px 16px',
                                    borderRadius: '12px',
                                    border: '1px solid #ffd8a8',
                                    marginBottom: '20px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    cursor: 'pointer',
                                    boxShadow: '0 2px 8px rgba(217, 72, 15, 0.05)'
                                }} onClick={() => setIsAnonymous(!isAnonymous)}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                        <div style={{
                                            width: '40px',
                                            height: '40px',
                                            borderRadius: '10px',
                                            background: '#f76707',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            fontSize: '20px',
                                            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                                        }}>
                                            <Shield size={20} color="white" />
                                        </div>
                                        <div>
                                            <div style={{ fontWeight: 700, color: '#d9480f', fontSize: '14px' }}>Posting Anonymously</div>
                                            <div style={{ fontSize: '12px', color: '#862e2e' }}>
                                                Your name will appear as "Anonymous Citizen" in the feed.
                                            </div>
                                        </div>
                                    </div>
                                    <div style={{
                                        width: '48px',
                                        height: '24px',
                                        borderRadius: '12px',
                                        background: isAnonymous ? '#f76707' : '#dee2e6',
                                        position: 'relative',
                                        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                                        border: isAnonymous ? 'none' : '1px solid var(--gray-300)'
                                    }}>
                                        <div style={{
                                            width: '18px',
                                            height: '18px',
                                            borderRadius: '50%',
                                            background: '#fff',
                                            position: 'absolute',
                                            top: '2px',
                                            left: isAnonymous ? '27px' : '3px',
                                            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                                            boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                                        }} />
                                    </div>
                                </div>

                                <div style={{ display: 'flex', gap: '15px', justifyContent: 'flex-end' }}>
                                    <button
                                        className="btn btn-outline"
                                        onClick={handleCancelReport}
                                        style={{ padding: '10px 20px' }}
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        className="btn btn-primary"
                                        onClick={handleFinalize}
                                        disabled={isFinalizing || !locationManualEntry}
                                        style={{
                                            padding: '10px 30px',
                                            fontWeight: 600,
                                            opacity: (isFinalizing || !locationManualEntry) ? 0.6 : 1,
                                            cursor: (isFinalizing || !locationManualEntry) ? 'not-allowed' : 'pointer'
                                        }}
                                    >
                                        {isFinalizing ? 'Sending...' : 'Confirm & Send Email'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    <aside style={{ flex: '0 0 380px' }}>
                        <div className="card card-elevated" style={{ marginBottom: 'var(--space-6)', position: 'sticky', top: 'var(--space-8)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', marginBottom: 'var(--space-6)' }}>
                                <div style={{
                                    width: '40px',
                                    height: '40px',
                                    borderRadius: 'var(--radius-lg)',
                                    background: 'var(--primary-blue-light)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    color: 'var(--primary-blue)'
                                }}>
                                    <PlusCircle size={20} />
                                </div>
                                <h2 style={{
                                    fontSize: 'var(--font-size-xl)',
                                    fontWeight: 'var(--font-weight-semibold)',
                                    color: 'var(--text-primary)',
                                    margin: 0
                                }}>
                                    Report an Issue
                                </h2>
                            </div>

                            <ErrorBanner message={submissionError} onClear={() => setSubmissionError(null)} />

                            <div style={{ display: 'flex', gap: 'var(--space-2)', marginBottom: 'var(--space-5)', alignItems: 'center', flexWrap: 'wrap' }}>
                                {[{ label: 'Text', icon: <FileText size={18} /> }, { label: 'Image', icon: <Camera size={18} /> }, { label: 'Video', icon: <Video size={18} /> }, { label: 'Audio', icon: <Volume2 size={18} /> }].map(({ label, icon }) => (
                                    <button
                                        key={label}
                                        onClick={() => {
                                            setPostType(label);
                                            if (label !== 'Audio') {
                                                setRecordedAudioUrl(null);
                                                if (selectedFile && selectedFile.name === "recorded_audio.wav") {
                                                    setSelectedFile(null);
                                                }
                                            }
                                        }}
                                        style={{
                                            flex: 1,
                                            minWidth: '80px',
                                            padding: 'var(--space-3) var(--space-4)',
                                            borderRadius: 'var(--radius-lg)',
                                            fontSize: 'var(--font-size-sm)',
                                            cursor: 'pointer',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            gap: '8px',
                                            border: postType === label ? '2px solid var(--primary-blue)' : '1.5px solid var(--gray-300)',
                                            background: postType === label ? 'var(--primary-blue-light)' : 'var(--white)',
                                            color: postType === label ? 'var(--primary-blue)' : 'var(--text-secondary)',
                                            fontWeight: postType === label ? 'var(--font-weight-semibold)' : 'var(--font-weight-medium)',
                                            transition: 'all var(--transition-fast)'
                                        }}
                                        onMouseEnter={(e) => {
                                            if (postType !== label) {
                                                e.currentTarget.style.borderColor = 'var(--primary-blue)';
                                                e.currentTarget.style.background = 'var(--gray-50)';
                                            }
                                        }}
                                        onMouseLeave={(e) => {
                                            if (postType !== label) {
                                                e.currentTarget.style.borderColor = 'var(--gray-300)';
                                                e.currentTarget.style.background = 'var(--white)';
                                            }
                                        }}
                                    >
                                        {icon}
                                        {label}
                                    </button>
                                ))}
                                <button
                                    onClick={isRecording ? stopRecording : startRecording}
                                    style={{
                                        width: '40px', height: '40px', borderRadius: '50%',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        border: 'none', background: isRecording ? '#ff4b4b' : 'var(--light-blue)',
                                        color: isRecording ? 'white' : 'var(--primary-blue)',
                                        cursor: 'pointer', transition: 'all 0.3s ease',
                                        boxShadow: isRecording ? '0 0 10px rgba(255, 75, 75, 0.5)' : 'none'
                                    }}
                                    title={isRecording ? "Stop Recording" : "Record Audio"}
                                >
                                    {isRecording ? <MicOff size={20} /> : <Mic size={20} />}
                                </button>
                            </div>

                            {isRecording && (
                                <div style={{ textAlign: 'center', marginBottom: '15px', color: '#ff4b4b', fontSize: '14px', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#ff4b4b', animation: 'pulse 1s infinite' }}></div>
                                    Recording...
                                </div>
                            )}

                            {recordedAudioUrl && !isRecording && (
                                <div style={{ marginBottom: '15px', background: 'var(--light-blue)', padding: '10px', borderRadius: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                    <p style={{ fontSize: '12px', fontWeight: 600, color: 'var(--primary-blue)' }}>Recorded Clip:</p>
                                    <audio src={recordedAudioUrl} controls style={{ width: '100%', height: '35px' }} />
                                    <button
                                        onClick={() => {
                                            setRecordedAudioUrl(null);
                                            setSelectedFile(null);
                                        }}
                                        style={{ background: 'none', border: 'none', color: '#ff4b4b', fontSize: '12px', cursor: 'pointer', textDecoration: 'underline' }}
                                    >
                                        Discard Recording
                                    </button>
                                </div>
                            )}

                            <textarea
                                className="form-control"
                                placeholder="Describe the issue..."
                                style={{ width: '100%', minHeight: '120px', marginBottom: '15px', borderRadius: '10px' }}
                                value={postText}
                                onChange={(e) => setPostText(e.target.value)}
                            />

                            <input
                                type="file"
                                ref={fileInputRef}
                                style={{ display: 'none' }}
                                accept="image/*,video/*,audio/*"
                                onChange={handleFileChange}
                            />

                            <div
                                onClick={() => fileInputRef.current.click()}
                                style={{
                                    border: '2px dashed var(--gray-medium)', borderRadius: '10px',
                                    padding: '20px', textAlign: 'center', marginBottom: '15px', cursor: 'pointer',
                                    position: 'relative', overflow: 'hidden'
                                }}
                            >
                                {filePreview ? (
                                    selectedFile && selectedFile.type.startsWith('video/') ? (
                                        <video
                                            src={filePreview}
                                            controls
                                            style={{ width: '100%', borderRadius: '5px', maxHeight: '150px', background: '#000' }}
                                        />
                                    ) : (
                                        <img src={filePreview} alt="Preview" style={{ width: '100%', borderRadius: '5px', maxHeight: '150px', objectFit: 'cover' }} />
                                    )
                                ) : (
                                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
                                        {postType === 'Video' ? <Video size={36} color="var(--text-light)" /> :
                                         postType === 'Audio' ? <Volume2 size={36} color="var(--text-light)" /> :
                                         <ImageIcon size={36} color="var(--text-light)" />}
                                        <p style={{ color: 'var(--text-light)', fontSize: '14px', fontWeight: 500 }}>
                                            Click to upload {postType === 'Audio' ? 'audio' : postType === 'Video' ? 'video' : 'image or video'}
                                        </p>
                                        <p style={{ color: 'var(--text-tertiary)', fontSize: '12px' }}>
                                            Supports JPG, PNG, MP4, MP3
                                        </p>
                                    </div>
                                )}
                            </div>

                            <div style={{ position: 'relative', marginBottom: '15px' }}>
                                <MapPin size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-light)' }} />
                                <input
                                    type="text"
                                    className="form-control"
                                    placeholder="Add location..."
                                    style={{ paddingLeft: '40px', borderRadius: '10px' }}
                                    value={location}
                                    onChange={(e) => setLocation(e.target.value)}
                                />
                            </div>

                            <button
                                className="btn btn-primary"
                                style={{ width: '100%', padding: '15px', fontWeight: 600, opacity: isSubmitting ? 0.7 : 1 }}
                                onClick={handleSubmit}
                                disabled={isSubmitting}
                            >
                                {isSubmitting ? 'Posting...' : 'Post Report'}
                            </button>
                        </div>

                        <div className="card" style={{ marginTop: 'var(--space-6)' }}>
                            <h3 style={{
                                fontSize: 'var(--font-size-lg)',
                                fontWeight: 'var(--font-weight-semibold)',
                                marginBottom: 'var(--space-5)',
                                color: 'var(--text-primary)',
                                display: 'flex',
                                alignItems: 'center',
                                gap: 'var(--space-2)'
                            }}>
                                <Award size={20} color="var(--primary-blue)" />
                                My Activity
                            </h3>
                            <StatItem label="Contribution Level" value="High" icon={<ThumbsUp size={18} />} />
                            <StatItem label="Active Issues" value="4" icon={<MessageSquare size={18} />} />
                            <StatItem label="Impact Points" value="850" icon={<TrendingUp size={18} />} />
                        </div>
                    </aside>

                    {/* Feed Section */}
                    <main style={{ flex: 1 }}>
                        <div style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginBottom: 'var(--space-6)',
                            flexWrap: 'wrap',
                            gap: 'var(--space-4)'
                        }}>
                            <div>
                                <h2 style={{
                                    fontSize: 'var(--font-size-3xl)',
                                    fontWeight: 'var(--font-weight-bold)',
                                    color: 'var(--text-primary)',
                                    marginBottom: 'var(--space-1)'
                                }}>
                                    Community Feed
                                </h2>
                                <p style={{
                                    fontSize: 'var(--font-size-sm)',
                                    color: 'var(--text-secondary)'
                                }}>
                                    Stay updated on civic issues in your community
                                </p>
                            </div>
                            <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
                                {['Latest', 'Trending', 'Nearby', 'Profile'].map((filter, idx) => (
                                    <button
                                        key={filter}
                                        className="btn"
                                        onClick={() => filter === 'Profile' ? window.location.href='/profile' : null}
                                        style={{
                                            borderRadius: 'var(--radius-full)',
                                            padding: 'var(--space-2) var(--space-4)',
                                            fontSize: 'var(--font-size-sm)',
                                            background: idx === 0 ? 'var(--primary-blue)' : 'transparent',
                                            color: idx === 0 ? 'var(--white)' : 'var(--text-secondary)',
                                            border: idx === 0 ? 'none' : '1.5px solid var(--gray-300)',
                                            fontWeight: idx === 0 ? 'var(--font-weight-semibold)' : 'var(--font-weight-medium)'
                                        }}
                                    >
                                        {filter}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {loadingFeed ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
                                {[1, 2, 3].map(i => <SkeletonPostCard key={i} />)}
                            </div>
                        ) : feed.length > 0 ? (
                            feed.map(post => (
                                <PostCard
                                    key={post.id}
                                    issue_id={post.id}
                                    user={post.reporter_display_name || post.reporter_username}
                                    time={new Date(post.created_at).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' }) + ' at ' + new Date(post.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    location={post.address}
                                    content={post.description}
                                    img={post.image_url ? `/${post.image_url}` : null}
                                    video_url={post.video_url || null}
                                    status={post.status}
                                    likes={post.likes}
                                    dislikes={post.dislikes}
                                    poll_results={post.poll_results}
                                    comments_count={post.comments_count}
                                    authUser={authUser}
                                />
                            ))
                        ) : (
                            <div className="card" style={{
                                textAlign: 'center',
                                padding: 'var(--space-16)',
                                background: 'var(--white)',
                                borderRadius: 'var(--radius-xl)'
                            }}>
                                <div style={{
                                    width: '80px',
                                    height: '80px',
                                    borderRadius: 'var(--radius-full)',
                                    background: 'var(--gray-100)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    margin: '0 auto var(--space-4)',
                                    color: 'var(--text-tertiary)'
                                }}>
                                    <FileText size={32} />
                                </div>
                                <h3 style={{
                                    fontSize: 'var(--font-size-xl)',
                                    fontWeight: 'var(--font-weight-semibold)',
                                    color: 'var(--text-primary)',
                                    marginBottom: 'var(--space-2)'
                                }}>
                                    No reports yet
                                </h3>
                                <p style={{
                                    fontSize: 'var(--font-size-base)',
                                    color: 'var(--text-secondary)',
                                    marginBottom: 'var(--space-6)'
                                }}>
                                    Be the first to report an issue and make a difference!
                                </p>
                                <button className="btn btn-primary" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
                                    <PlusCircle size={18} />
                                    Report an Issue
                                </button>
                            </div>
                        )}

                        {/* Static examples if feed is empty for fallback/demo */}
                        {feed.length === 0 && (
                            <>
                                <PostCard
                                    issue_id="demo-1"
                                    user="Michael Chen"
                                    time="2 hours ago"
                                    location="Central Park West"
                                    content="Found a broken bench near the playground. Needs immediate repair as it's a safety hazard for kids."
                                    img="https://images.unsplash.com/photo-1599839575945-a9e5af0c3fa5?auto=format&fit=crop&w=800&q=80"
                                    likes={0}
                                    dislikes={0}
                                    comments_count={0}
                                    poll_results={{ "Resolved": 0, "Under Construction": 0, "Not Resolved": 0 }}
                                    authUser={authUser}
                                />
                                <PostCard
                                    issue_id="demo-2"
                                    user="Jane Smith"
                                    time="5 hours ago"
                                    location="Main St & 4th Ave"
                                    content="Street light has been flickering for three nights. Reported to utility but no response yet."
                                    likes={0}
                                    dislikes={0}
                                    comments_count={0}
                                    poll_results={{ "Resolved": 0, "Under Construction": 0, "Not Resolved": 0 }}
                                    authUser={authUser}
                                />
                            </>
                        )}
                    </main>
                </div>
            </div>
        </div >
    );
};


export default Dashboard;
