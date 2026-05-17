import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, Shield, Award, MapPinned, MessageSquare, AlertCircle, Eye, EyeOff, ChevronRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiClient, API_ENDPOINTS } from '../services/api';

const LoginFeatureItem = ({ icon, text }) => (
    <li style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '12px', animation: 'slideInLeft var(--transition-base) ease-out' }}>
        <div style={{ background: 'rgba(255, 255, 255, 0.15)', backdropFilter: 'blur(10px)', width: '36px', height: '36px', borderRadius: 'var(--radius-lg)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            {icon}
        </div>
        <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-medium)', opacity: 0.95 }}>{text}</span>
    </li>
);

const Login = () => {
    const [loginType, setLoginType] = useState('user'); // 'user' or 'authority'
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setIsSubmitting(true);

        try {
            await login(email, password, loginType);
            if (loginType === 'authority') {
                navigate('/authority/dashboard');
            } else {
                navigate('/dashboard');
            }
        } catch (err) {
            setError(err.message || 'Login failed. Please try again.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <section style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 'var(--space-8)',
            background: 'linear-gradient(135deg, var(--gray-50) 0%, var(--white) 100%)',
            minHeight: 'calc(100vh - 72px)'
        }}>
            <div className="container" style={{ display: 'flex', justifyContent: 'center', maxWidth: '1100px' }}>
                <div style={{
                    display: 'flex',
                    maxWidth: '1000px',
                    width: '100%',
                    background: 'var(--white)',
                    borderRadius: 'var(--radius-2xl)',
                    overflow: 'hidden',
                    boxShadow: '0 20px 50px rgba(0, 0, 0, 0.08)',
                    animation: 'fadeIn var(--transition-slow) ease-out',
                    border: '1px solid rgba(0, 0, 0, 0.04)'
                }}>
                    {/* Left panel - Info */}
                    <div style={{
                        flex: 1,
                        background: 'linear-gradient(135deg, var(--primary-blue) 0%, var(--accent-blue) 50%, var(--primary-blue-dark) 100%)',
                        color: 'var(--white)',
                        padding: 'var(--space-16) var(--space-10)',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        position: 'relative',
                        overflow: 'hidden'
                    }}>
                        <div style={{
                            position: 'absolute',
                            inset: 0,
                            background: 'url("data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=\'%23ffffff\' fill-opacity=\'0.05\'%3E%3Cpath d=\'M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")',
                            opacity: 0.1
                        }} />
                        <div style={{ position: 'relative', zIndex: 1 }}>
                            <div style={{
                                width: '64px',
                                height: '64px',
                                borderRadius: 'var(--radius-lg)',
                                background: 'rgba(255, 255, 255, 0.2)',
                                backdropFilter: 'blur(10px)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                marginBottom: 'var(--space-6)',
                                border: '1px solid rgba(255, 255, 255, 0.3)',
                                animation: 'scaleIn var(--transition-base) ease-out'
                            }}>
                                <Shield size={32} />
                            </div>
                            <h2 style={{
                                fontSize: 'var(--font-size-4xl)',
                                marginBottom: 'var(--space-4)',
                                fontWeight: 'var(--font-weight-bold)',
                                lineHeight: 'var(--line-height-tight)',
                                fontFamily: 'var(--font-family-display)',
                            }}>Welcome Back to Civica</h2>
                            <p style={{
                                marginBottom: 'var(--space-8)',
                                fontSize: 'var(--font-size-base)',
                                opacity: 0.95,
                                lineHeight: 'var(--line-height-relaxed)'
                            }}>
                                Log in to your account to continue making your community a better place.
                            </p>
                        </div>
                        <ul style={{ listStyle: 'none', marginTop: '0' }}>
                            <LoginFeatureItem icon={<Shield size={18} />} text="Identity protected & secure" />
                            <LoginFeatureItem icon={<Award size={18} />} text="Earn rewards for reporting" />
                            <LoginFeatureItem icon={<MapPinned size={18} />} text="Track issue resolution" />
                            <LoginFeatureItem icon={<MessageSquare size={18} />} text="Engage with community" />
                        </ul>
                    </div>

                    <div style={{
                        flex: 1,
                        padding: 'var(--space-16) var(--space-10)',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'center',
                        background: 'var(--white)'
                    }}>
                        <div style={{ textAlign: 'center', marginBottom: 'var(--space-8)', animation: 'fadeIn var(--transition-base) ease-out' }}>
                            {/* Role Toggle */}
                            <div style={{
                                display: 'inline-flex',
                                background: 'var(--gray-100)',
                                padding: '4px',
                                borderRadius: '12px',
                                marginBottom: '24px',
                                border: '1px solid var(--gray-200)'
                            }}>
                                <button
                                    onClick={() => setLoginType('user')}
                                    style={{
                                        padding: '8px 20px',
                                        borderRadius: '10px',
                                        border: 'none',
                                        background: loginType === 'user' ? 'var(--white)' : 'transparent',
                                        color: loginType === 'user' ? 'var(--primary-blue)' : 'var(--text-secondary)',
                                        fontWeight: '600',
                                        fontSize: '14px',
                                        cursor: 'pointer',
                                        boxShadow: loginType === 'user' ? 'var(--shadow-sm)' : 'none',
                                        transition: 'all 0.2s'
                                    }}
                                >
                                    Public User
                                </button>
                                <button
                                    onClick={() => setLoginType('authority')}
                                    style={{
                                        padding: '8px 20px',
                                        borderRadius: '10px',
                                        border: 'none',
                                        background: loginType === 'authority' ? 'var(--white)' : 'transparent',
                                        color: loginType === 'authority' ? 'var(--primary-blue)' : 'var(--text-secondary)',
                                        fontWeight: '600',
                                        fontSize: '14px',
                                        cursor: 'pointer',
                                        boxShadow: loginType === 'authority' ? 'var(--shadow-sm)' : 'none',
                                        transition: 'all 0.2s'
                                    }}
                                >
                                    Authority / Admin
                                </button>
                            </div>

                            <h1 style={{
                                fontSize: 'var(--font-size-3xl)',
                                color: 'var(--text-primary)',
                                marginBottom: 'var(--space-2)',
                                fontWeight: 'var(--font-weight-bold)',
                                fontFamily: 'var(--font-family-display)'
                            }}>
                                {loginType === 'user' ? 'Log In' : 'Authority Access'}
                            </h1>
                            <p style={{
                                color: 'var(--text-secondary)',
                                fontSize: 'var(--font-size-base)',
                                fontWeight: 'var(--font-weight-medium)'
                            }}>
                                {loginType === 'user' ? 'Access your Civica account' : 'Secure official portal'}
                            </p>
                        </div>

                        {error && (
                            <div style={{
                                backgroundColor: '#fef2f2',
                                color: '#dc2626',
                                padding: 'var(--space-4)',
                                borderRadius: 'var(--radius-lg)',
                                marginBottom: 'var(--space-6)',
                                display: 'flex',
                                gap: 'var(--space-3)',
                                border: '1px solid #fecaca',
                                animation: 'slideDown var(--transition-base) ease-out'
                            }}>
                                <AlertCircle size={20} style={{ flexShrink: 0, marginTop: '2px' }} />
                                <div>
                                    <p style={{ fontWeight: 'var(--font-weight-medium)', marginBottom: '4px' }}>Error</p>
                                    <p style={{ fontSize: 'var(--font-size-sm)' }}>{error}</p>
                                </div>
                            </div>
                        )}

                        <form onSubmit={handleSubmit} style={{ animation: 'fadeIn var(--transition-base) ease-out' }}>
                            <div style={{ marginBottom: 'var(--space-6)' }}>
                                <label style={{ display: 'block', marginBottom: 'var(--space-2)', fontWeight: 'var(--font-weight-medium)', color: 'var(--text-primary)', fontSize: 'var(--font-size-sm)' }}>
                                    {loginType === 'user' ? 'Email Address' : 'Official Email'}
                                </label>
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder={loginType === 'user' ? 'your.email@example.com' : 'name@department.gov.in'}
                                    className="form-control"
                                    required
                                />
                            </div>

                            <div style={{ marginBottom: 'var(--space-6)' }}>
                                <label style={{ display: 'block', marginBottom: 'var(--space-2)', fontWeight: 'var(--font-weight-medium)', color: 'var(--text-primary)', fontSize: 'var(--font-size-sm)' }}>
                                    Password
                                </label>
                                <div style={{ position: 'relative' }}>
                                    <input
                                        type={showPassword ? 'text' : 'password'}
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        placeholder="••••••••"
                                        className="form-control"
                                        required
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        style={{
                                            position: 'absolute',
                                            right: 'var(--space-4)',
                                            top: '50%',
                                            transform: 'translateY(-50%)',
                                            background: 'none',
                                            border: 'none',
                                            cursor: 'pointer',
                                            color: 'var(--text-secondary)',
                                            display: 'flex',
                                            alignItems: 'center'
                                        }}
                                    >
                                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                    </button>
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="btn btn-primary"
                                style={{
                                    width: '100%',
                                    marginBottom: 'var(--space-4)',
                                    fontSize: 'var(--font-size-base)',
                                    fontWeight: 'var(--font-weight-semibold)',
                                    transition: 'all var(--transition-base)'
                                }}
                            >
                                {isSubmitting ? (
                                    <>
                                        <span style={{ display: 'inline-block', animation: 'spin 1s linear infinite' }}>⏳</span>
                                        Signing in...
                                    </>
                                ) : (
                                    <>
                                        Sign In
                                        <ChevronRight size={18} />
                                    </>
                                )}
                            </button>
                        </form>

                        <div style={{ textAlign: 'center', marginTop: 'var(--space-8)' }}>
                            <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--font-size-sm)' }}>
                                Don't have an account?{' '}
                                <Link to="/signup" style={{ color: 'var(--primary-blue)', fontWeight: 'var(--font-weight-semibold)', textDecoration: 'none', transition: 'color var(--transition-fast)' }} onMouseEnter={(e) => e.currentTarget.style.color = 'var(--primary-blue-hover)'} onMouseLeave={(e) => e.currentTarget.style.color = 'var(--primary-blue)'}>
                                    Sign Up
                                </Link>
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default Login;

