import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import ImpactStatCard from '../components/ImpactStatCard';
import { apiClient, API_ENDPOINTS } from '../services/api';
import PostCard from '../components/PostCard';
import { 
    Camera, ThumbsUp, MessageSquare, MapPin, 
    Calendar, Link as LinkIcon, Edit, Settings, 
    PlusCircle, CheckCircle2, Star, Users, 
    Award, FileText, Shield 
} from 'lucide-react';

const Stat = ({ value, label, icon }) => (
    <div style={{ textAlign: 'center', padding: 'var(--space-4)' }}>
        <div style={{
            fontSize: 'var(--font-size-2xl)',
            fontWeight: 'var(--font-weight-bold)',
            color: 'var(--text-primary)',
            marginBottom: 'var(--space-1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 'var(--space-2)'
        }}>
            {icon}
            {value}
        </div>
        <div style={{
            fontSize: 'var(--font-size-sm)',
            color: 'var(--text-secondary)',
            fontWeight: 'var(--font-weight-medium)'
        }}>{label}</div>
    </div>
);

const MetaItem = ({ icon, text }) => (
    <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 'var(--space-2)',
        color: 'var(--text-secondary)',
        fontSize: 'var(--font-size-sm)',
        padding: 'var(--space-2) var(--space-3)',
        background: 'var(--gray-50)',
        borderRadius: 'var(--radius-md)',
        fontWeight: 'var(--font-weight-medium)'
    }}>
        <span style={{ color: 'var(--primary-blue)', display: 'flex' }}>{icon}</span>
        {text}
    </div>
);

const Tab = ({ active, onClick, label }) => (
    <div
        onClick={onClick}
        style={{
            padding: 'var(--space-4) var(--space-6)',
            cursor: 'pointer',
            fontWeight: active ? 'var(--font-weight-semibold)' : 'var(--font-weight-medium)',
            color: active ? 'var(--primary-blue)' : 'var(--text-secondary)',
            borderBottom: active ? '3px solid var(--primary-blue)' : '3px solid transparent',
            transition: 'all var(--transition-base)',
            position: 'relative',
            fontSize: 'var(--font-size-base)'
        }}
        onMouseEnter={(e) => {
            if (!active) {
                e.currentTarget.style.color = 'var(--primary-blue)';
                e.currentTarget.style.background = 'var(--gray-50)';
            }
        }}
        onMouseLeave={(e) => {
            if (!active) {
                e.currentTarget.style.color = 'var(--text-secondary)';
                e.currentTarget.style.background = 'transparent';
            }
        }}
    >
        {label}
    </div>
);



const Achievement = ({ icon, title, desc, color = 'var(--primary-blue)' }) => (
    <div style={{
        textAlign: 'center',
        padding: 'var(--space-5)',
        borderRadius: 'var(--radius-lg)',
        background: 'var(--gray-50)',
        border: `2px solid ${color}20`,
        transition: 'all var(--transition-base)'
    }}
        onMouseEnter={(e) => {
            e.currentTarget.style.background = `${color}10`;
            e.currentTarget.style.transform = 'translateY(-2px)';
            e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
        }}
        onMouseLeave={(e) => {
            e.currentTarget.style.background = 'var(--gray-50)';
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = 'none';
        }}
    >
        <div style={{
            fontSize: 'var(--font-size-3xl)',
            marginBottom: 'var(--space-2)',
            lineHeight: 1
        }}>{icon}</div>
        <h4 style={{
            fontSize: 'var(--font-size-sm)',
            fontWeight: 'var(--font-weight-semibold)',
            marginBottom: 'var(--space-1)',
            color: 'var(--text-primary)'
        }}>{title}</h4>
        <p style={{
            fontSize: 'var(--font-size-xs)',
            color: 'var(--text-tertiary)',
            lineHeight: 'var(--line-height-normal)'
        }}>{desc}</p>
    </div>
);

const Profile = () => {
    const [activeTab, setActiveTab] = useState('posts');
    const [myPosts, setMyPosts] = useState([]);
    const [loadingPosts, setLoadingPosts] = useState(true);
    const [isEditing, setIsEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const { user, fetchUserProfile } = useAuth();
    const [editData, setEditData] = useState({
        full_name: '',
        bio: '',
        city: '',
        website: ''
    });

    const fileInputRef = useRef(null);
    const coverInputRef = useRef(null);
    const [uploading, setUploading] = useState({ profile: false, cover: false });

    useEffect(() => {
        if (user) {
            setEditData({
                full_name: user.full_name || user.username || '',
                bio: user.bio || '',
                city: user.city || '',
                website: user.website || ''
            });
        }
    }, [user]);

    useEffect(() => {
        const fetchMyPosts = async () => {
            try {
                setLoadingPosts(true);
                const response = await apiClient.get(API_ENDPOINTS.POSTS_ME);
                setMyPosts(response.data);
            } catch (error) {
                console.error("Error fetching user posts:", error);
            } finally {
                setLoadingPosts(false);
            }
        };

        if (user) {
            fetchMyPosts();
        }
    }, [user]);

    const handleEdit = () => {
        setIsEditing(true);
    };

    const handleCancel = () => {
        setIsEditing(false);
        if (user) {
            setEditData({
                full_name: user.full_name || user.username || '',
                bio: user.bio || '',
                city: user.city || '',
                website: user.website || ''
            });
        }
    };

    const handleSave = async () => {
        try {
            setSaving(true);
            await apiClient.put(API_ENDPOINTS.USER_UPDATE, editData);
            await fetchUserProfile(); // Refresh global user state
            setIsEditing(false);
            alert('Profile updated successfully!');
        } catch (error) {
            console.error("Error saving profile:", error);
            alert('Failed to update profile. Please try again.');
        } finally {
            setSaving(false);
        }
    };

    const handleProfilePicChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        try {
            setUploading(prev => ({ ...prev, profile: true }));
            const formData = new FormData();
            formData.append('file', file);
            await apiClient.post(API_ENDPOINTS.USER_PROFILE_PIC, formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            await fetchUserProfile();
            alert('Profile picture updated!');
        } catch (error) {
            console.error("Error updating profile picture:", error);
            alert('Failed to update profile picture.');
        } finally {
            setUploading(prev => ({ ...prev, profile: false }));
        }
    };

    const handleCoverPicChange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        try {
            setUploading(prev => ({ ...prev, cover: true }));
            const formData = new FormData();
            formData.append('file', file);
            await apiClient.post(API_ENDPOINTS.USER_COVER_PIC, formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            await fetchUserProfile();
            alert('Cover photo updated!');
        } catch (error) {
            console.error("Error updating cover photo:", error);
            alert('Failed to update cover photo.');
        } finally {
            setUploading(prev => ({ ...prev, cover: false }));
        }
    };

    // Use real user data where available
    const profileData = {
        name: user?.full_name || user?.username || 'Citizen',
        bio: user?.bio || 'Community Advocate & Urban Explorer',
        location: user?.city || 'Civica City',
        joinedDate: user?.created_at ? new Date(user.created_at).toLocaleDateString('en-US', { month: 'short', year: 'numeric' }) : 'Oct 2023',
        website: user?.website || 'civica.io',
        issuesReported: user?.issues_count || 0,
        issuesResolved: user?.resolved_count || 0,
        impactPoints: (user?.stars || 0) * 10,
        followers: 0,
        resolutionRate: user?.issues_count ? Math.round((user.resolved_count / user.issues_count) * 100) : 0,
        stars: user?.stars || 0,
        isCouponEligible: user?.is_coupon_eligible || false,
        profilePic: user?.profile_image_url,
        coverPic: user?.cover_image_url
    };

    return (
        <div style={{ background: 'var(--gray-50)', minHeight: '100vh', paddingBottom: 'var(--space-8)' }}>
            <div className="container" style={{ paddingTop: 'var(--space-8)' }}>
                {/* Profile Header Card */}
                <div className="card" style={{
                    overflow: 'hidden',
                    marginBottom: 'var(--space-8)',
                    padding: 0,
                    animation: 'fadeIn var(--transition-base) ease-out'
                }}>
                    {/* Hidden Inputs */}
                    <input 
                        type="file" 
                        ref={fileInputRef} 
                        onChange={handleProfilePicChange} 
                        accept="image/*" 
                        style={{ display: 'none' }} 
                    />
                    <input 
                        type="file" 
                        ref={coverInputRef} 
                        onChange={handleCoverPicChange} 
                        accept="image/*" 
                        style={{ display: 'none' }} 
                    />

                    {/* Cover Banner */}
                    <div style={{
                        height: '240px',
                        background: profileData.coverPic ? `url(${profileData.coverPic}) center/cover no-repeat` : 'linear-gradient(135deg, var(--primary-blue) 0%, var(--accent-blue) 50%, var(--primary-blue-dark) 100%)',
                        position: 'relative',
                        overflow: 'hidden'
                    }}>
                        <div style={{
                            position: 'absolute',
                            inset: 0,
                            background: 'url("data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=\'%23ffffff\' fill-opacity=\'0.05\'%3E%3Cpath d=\'M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")',
                            opacity: 0.1
                        }} />
                        <button 
                            onClick={() => coverInputRef.current?.click()}
                            disabled={uploading.cover}
                            style={{
                                position: 'absolute',
                                bottom: 'var(--space-5)',
                                right: 'var(--space-5)',
                                background: 'rgba(255, 255, 255, 0.15)',
                                backdropFilter: 'blur(10px)',
                                border: '1.5px solid rgba(255, 255, 255, 0.3)',
                                color: 'white',
                                padding: 'var(--space-2) var(--space-4)',
                                borderRadius: 'var(--radius-lg)',
                                display: 'flex',
                                alignItems: 'center',
                                gap: 'var(--space-2)',
                                cursor: 'pointer',
                                fontSize: 'var(--font-size-sm)',
                                fontWeight: 'var(--font-weight-medium)',
                                transition: 'all var(--transition-fast)'
                            }}
                            onMouseEnter={(e) => {
                                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.25)';
                                e.currentTarget.style.transform = 'scale(1.05)';
                            }}
                            onMouseLeave={(e) => {
                                e.currentTarget.style.background = 'rgba(255, 255, 255, 0.15)';
                                e.currentTarget.style.transform = 'scale(1)';
                            }}
                        >
                            <Camera size={16} />
                            {uploading.cover ? 'Uploading...' : 'Edit Cover'}
                        </button>
                    </div>

                    {/* Profile Info */}
                    <div style={{ padding: '0 var(--space-8) var(--space-6)', position: 'relative' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 'var(--space-4)' }}>
                            <div style={{ marginTop: '-80px', flex: 1 }}>
                                <div 
                                    onClick={() => fileInputRef.current?.click()}
                                    style={{
                                        width: '160px',
                                        height: '160px',
                                        borderRadius: 'var(--radius-full)',
                                        border: '5px solid var(--white)',
                                        background: profileData.profilePic ? `url(${profileData.profilePic}) center/cover no-repeat` : 'linear-gradient(135deg, var(--primary-blue), var(--accent-blue))',
                                        overflow: 'hidden',
                                        marginBottom: 'var(--space-4)',
                                        boxShadow: 'var(--shadow-lg)',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        color: 'white',
                                        fontSize: 'var(--font-size-4xl)',
                                        fontWeight: 'var(--font-weight-bold)',
                                        cursor: 'pointer',
                                        position: 'relative'
                                    }}
                                    onMouseEnter={(e) => {
                                        const overlay = e.currentTarget.querySelector('.photo-overlay');
                                        if (overlay) overlay.style.opacity = '1';
                                    }}
                                    onMouseLeave={(e) => {
                                        const overlay = e.currentTarget.querySelector('.photo-overlay');
                                        if (overlay) overlay.style.opacity = '0';
                                    }}
                                >
                                    {!profileData.profilePic && (profileData.name?.[0]?.toUpperCase() || 'U')}
                                    
                                    {/* Edit Overlay */}
                                    <div className="photo-overlay" style={{
                                        position: 'absolute',
                                        inset: 0,
                                        background: 'rgba(0, 0, 0, 0.4)',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        opacity: 0,
                                        transition: 'opacity 0.2s ease',
                                        gap: 'var(--space-1)'
                                    }}>
                                        <Camera size={24} />
                                        <span style={{ fontSize: 'var(--font-size-xs)', fontWeight: 'var(--font-weight-medium)' }}>
                                            {uploading.profile ? 'Uploading...' : 'Change Photo'}
                                        </span>
                                    </div>
                                </div>
                                {isEditing ? (
                                    <input
                                        type="text"
                                        value={editData.full_name}
                                        onChange={(e) => setEditData({ ...editData, full_name: e.target.value })}
                                        style={{
                                            fontSize: 'var(--font-size-2xl)',
                                            fontWeight: 'var(--font-weight-bold)',
                                            marginBottom: 'var(--space-2)',
                                            width: '100%',
                                            padding: 'var(--space-2)',
                                            borderRadius: 'var(--radius-md)',
                                            border: '1px solid var(--primary-blue)'
                                        }}
                                        placeholder="Your Name"
                                    />
                                ) : (
                                    <h1 style={{
                                        fontSize: 'var(--font-size-3xl)',
                                        fontWeight: 'var(--font-weight-bold)',
                                        marginBottom: 'var(--space-2)',
                                        color: 'var(--text-primary)'
                                    }}>{profileData.name}</h1>
                                )}
                                
                                {isEditing ? (
                                    <textarea
                                        value={editData.bio}
                                        onChange={(e) => setEditData({ ...editData, bio: e.target.value })}
                                        style={{
                                            color: 'var(--text-secondary)',
                                            marginBottom: 'var(--space-4)',
                                            fontSize: 'var(--font-size-base)',
                                            width: '100%',
                                            padding: 'var(--space-2)',
                                            borderRadius: 'var(--radius-md)',
                                            border: '1px solid var(--gray-300)',
                                            minHeight: '80px',
                                            resize: 'vertical'
                                        }}
                                        placeholder="Tell us about yourself..."
                                    />
                                ) : (
                                    <p style={{
                                        color: 'var(--text-secondary)',
                                        marginBottom: 'var(--space-4)',
                                        fontSize: 'var(--font-size-base)'
                                    }}>{profileData.bio}</p>
                                )}

                                <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
                                    {isEditing ? (
                                        <>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', background: 'var(--white)', padding: 'var(--space-2)', borderRadius: 'var(--radius-md)', border: '1px solid var(--gray-300)' }}>
                                                <MapPin size={16} />
                                                <input
                                                    type="text"
                                                    value={editData.city}
                                                    onChange={(e) => setEditData({ ...editData, city: e.target.value })}
                                                    style={{ border: 'none', outline: 'none', fontSize: 'var(--font-size-sm)' }}
                                                    placeholder="City"
                                                />
                                            </div>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', background: 'var(--white)', padding: 'var(--space-2)', borderRadius: 'var(--radius-md)', border: '1px solid var(--gray-300)' }}>
                                                <LinkIcon size={16} />
                                                <input
                                                    type="text"
                                                    value={editData.website}
                                                    onChange={(e) => setEditData({ ...editData, website: e.target.value })}
                                                    style={{ border: 'none', outline: 'none', fontSize: 'var(--font-size-sm)' }}
                                                    placeholder="Website"
                                                />
                                            </div>
                                        </>
                                    ) : (
                                        <>
                                            <MetaItem icon={<MapPin size={16} />} text={profileData.location} />
                                            <MetaItem icon={<Calendar size={16} />} text={`Joined ${profileData.joinedDate}`} />
                                            <MetaItem icon={<LinkIcon size={16} />} text={profileData.website} />
                                        </>
                                    )}
                                </div>
                            </div>

                            <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
                                {isEditing ? (
                                    <>
                                        <button 
                                            className="btn btn-primary" 
                                            onClick={handleSave}
                                            disabled={saving}
                                            style={{ padding: 'var(--space-3) var(--space-5)' }}
                                        >
                                            {saving ? 'Saving...' : 'Save Changes'}
                                        </button>
                                        <button 
                                            className="btn btn-outline" 
                                            onClick={handleCancel}
                                            disabled={saving}
                                            style={{ padding: 'var(--space-3) var(--space-5)' }}
                                        >
                                            Cancel
                                        </button>
                                    </>
                                ) : (
                                    <button 
                                        className="btn btn-outline" 
                                        onClick={handleEdit}
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: 'var(--space-2)',
                                            padding: 'var(--space-3) var(--space-5)'
                                        }}
                                    >
                                        <Edit size={18} />
                                        Edit Profile
                                    </button>
                                )}
                                <button className="btn btn-outline" style={{ padding: 'var(--space-3)' }}>
                                    <Settings size={20} />
                                </button>
                            </div>
                        </div>

                        {/* Stats Bar (Dashboard Style) */}
                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                            gap: 'var(--space-6)',
                            marginTop: 'var(--space-8)',
                            padding: 'var(--space-6) 0',
                            borderTop: '1px solid var(--gray-200)'
                        }}>
                            <ImpactStatCard
                                icon={<PlusCircle size={24} />}
                                label="Issues Reported"
                                value={profileData.issuesReported}
                                subtext="Total contributions"
                                color="var(--primary-blue)"
                            />
                            <ImpactStatCard
                                icon={<CheckCircle2 size={24} />}
                                label="Issues Resolved"
                                value={profileData.issuesResolved}
                                subtext="Impact made"
                                color="var(--severity-success)"
                            />
                            <ImpactStatCard
                                icon={<Star size={24} />}
                                label="Impact Stars"
                                value={profileData.stars}
                                subtext="Community trust"
                                color="#ffd700"
                            />

                        </div>
                    </div>
                </div>

                <div style={{ display: 'flex', gap: 'var(--space-6)', flexWrap: 'wrap' }}>
                    {/* Main Content */}
                    <div style={{ flex: '1 1 600px', minWidth: 0 }}>
                        <div className="card" style={{ overflow: 'hidden', padding: 0 }}>
                            <div style={{
                                display: 'flex',
                                borderBottom: '1px solid var(--gray-200)',
                                background: 'var(--gray-50)'
                            }}>
                                <Tab
                                    active={activeTab === 'posts'}
                                    onClick={() => setActiveTab('posts')}
                                    label="Issues Posted"
                                />
                                <Tab
                                    active={activeTab === 'saved'}
                                    onClick={() => setActiveTab('saved')}
                                    label="Saved Issues"
                                />
                                <Tab
                                    active={activeTab === 'activity'}
                                    onClick={() => setActiveTab('activity')}
                                    label="Recent Activity"
                                />
                            </div>

                            <div style={{ padding: 'var(--space-6)' }}>
                                <div style={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: 'var(--space-6)'
                                }}>
                                    {loadingPosts ? (
                                        [1, 2, 3].map(i => (
                                            <div key={i} style={{ height: '300px', borderRadius: 'var(--radius-lg)', background: 'var(--gray-200)', animation: 'pulse 1.5s infinite ease-in-out' }} />
                                        ))
                                    ) : myPosts.length > 0 ? (
                                        myPosts.map(post => (
                                            <PostCard
                                                key={post.id}
                                                issue_id={post.id}
                                                user={user?.full_name || post.user_email?.split('@')[0] || user?.username || 'User'}
                                                time={new Date(post.created_at).toLocaleString()}
                                                location={post.address || "Location unavailable"}
                                                content={post.description}
                                                img={post.image_url ? `/${post.image_url}` : null}
                                                video_url={post.video_url}
                                                status={post.status || 'Pending'}
                                                likes={post.likes}
                                                dislikes={post.dislikes || 0}
                                                poll_results={post.poll_results}
                                                comments_count={post.comments_count}
                                                authUser={user}
                                            />
                                        ))
                                    ) : (
                                        <div style={{
                                            textAlign: 'center',
                                            padding: 'var(--space-10)',
                                            color: 'var(--text-tertiary)'
                                        }}>
                                            <FileText size={48} style={{ margin: '0 auto 10px', opacity: 0.5 }} />
                                            <p>You haven't reported any issues yet.</p>
                                        </div>
                                    )}
                                    <div style={{
                                        minHeight: '100px',
                                        borderRadius: 'var(--radius-lg)',
                                        background: 'var(--gray-100)',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        border: '2px dashed var(--gray-300)',
                                        cursor: 'pointer',
                                        color: 'var(--text-tertiary)',
                                        fontSize: 'var(--font-size-sm)',
                                        fontWeight: 'var(--font-weight-medium)',
                                        transition: 'all var(--transition-fast)'
                                    }}
                                        onClick={() => window.location.href = '/dashboard'}
                                        onMouseEnter={(e) => {
                                            e.currentTarget.style.borderColor = 'var(--primary-blue)';
                                            e.currentTarget.style.color = 'var(--primary-blue)';
                                            e.currentTarget.style.background = 'var(--primary-blue-light)';
                                        }}
                                        onMouseLeave={(e) => {
                                            e.currentTarget.style.borderColor = 'var(--gray-300)';
                                            e.currentTarget.style.color = 'var(--text-tertiary)';
                                            e.currentTarget.style.background = 'var(--gray-100)';
                                        }}
                                    >
                                        + Create New
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Sidebar */}
                    <div style={{ flex: '0 0 320px' }}>
                        {/* Achievements */}
                        <div className="card" style={{ marginBottom: 'var(--space-6)' }}>
                            <h3 style={{
                                fontSize: 'var(--font-size-lg)',
                                fontWeight: 'var(--font-weight-semibold)',
                                marginBottom: 'var(--space-5)',
                                display: 'flex',
                                alignItems: 'center',
                                gap: 'var(--space-2)',
                                color: 'var(--text-primary)'
                            }}>
                                <Award size={20} color="var(--primary-blue)" />
                                Achievements
                            </h3>
                            <div style={{
                                display: 'grid',
                                gridTemplateColumns: '1fr 1fr',
                                gap: 'var(--space-3)',
                                marginBottom: 'var(--space-5)'
                            }}>
                                <Achievement
                                    icon="🛡️"
                                    title="Guardian"
                                    desc="Reported 10+ issues"
                                    color="var(--primary-blue)"
                                />
                                <Achievement
                                    icon="⚡"
                                    title="Quick Fix"
                                    desc="First resolution"
                                    color="var(--severity-success)"
                                />
                                <Achievement
                                    icon="🌟"
                                    title="Top Contributor"
                                    desc="Top 1% in city"
                                    color="var(--severity-medium)"
                                />
                                <Achievement
                                    icon="🤝"
                                    title="Team Player"
                                    desc="50+ comments"
                                    color="var(--accent-blue)"
                                />
                            </div>
                            <button className="btn btn-primary" style={{
                                width: '100%',
                                padding: 'var(--space-3)',
                                fontSize: 'var(--font-size-sm)'
                            }}>
                                View All Rewards
                            </button>
                        </div>

                        {/* About */}
                        <div className="card">
                            <h3 style={{
                                fontSize: 'var(--font-size-lg)',
                                fontWeight: 'var(--font-weight-semibold)',
                                marginBottom: 'var(--space-4)',
                                color: 'var(--text-primary)'
                            }}>About Me</h3>
                            <p style={{
                                color: 'var(--text-secondary)',
                                fontSize: 'var(--font-size-sm)',
                                lineHeight: 'var(--line-height-relaxed)'
                            }}>
                                Passionate about improving urban infrastructure and community safety. Always on the lookout for ways to help my neighbors.
                            </p>
                        </div>

                        {/* Impact Stats */}
                        <div style={{ marginTop: 'var(--space-6)' }}>
                            <ImpactStatCard
                                icon={<Shield size={24} />}
                                label="Resolution Rate"
                                value={`${profileData.resolutionRate}%`}
                                subtext="Success rate"
                                color="var(--severity-success)"
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Profile;
