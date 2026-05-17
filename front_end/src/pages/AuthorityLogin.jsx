import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, Shield, Award, MapPinned, MessageSquare, AlertCircle, Building2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiClient, API_ENDPOINTS } from '../services/api';

const LoginFeatureItem = ({ icon, text }) => (
    <li style={{ marginBottom: '15px', display: 'flex', alignItems: 'center', gap: '10px' }}>
        <div style={{ background: 'rgba(255, 255, 255, 0.2)', width: '30px', height: '30px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {icon}
        </div>
        <span>{text}</span>
    </li>
);

const AuthorityLogin = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setIsSubmitting(true);

        try {
            await login(email, password, 'authority');
            navigate('/authority/dashboard');
        } catch (err) {
            setError(err.message || 'Login failed. Please verify your credentials.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <section style={{
            flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '60px 0'
        }}>
            <div className="container" style={{ display: 'flex', justifyContent: 'center' }}>
                <div style={{
                    display: 'flex', maxWidth: '1000px', width: '100%',
                    background: 'var(--white)', borderRadius: '15px', overflow: 'hidden',
                    boxShadow: 'var(--shadow)'
                }}>
                    {/* Left panel - Info */}
                    <div style={{
                        flex: 1, background: 'linear-gradient(135deg, #1e3c72, #2a5298)',
                        color: 'var(--white)', padding: '60px 40px', display: 'flex',
                        flexDirection: 'column', justifyContent: 'center'
                    }}>
                        <h2 style={{ fontSize: '32px', marginBottom: '20px', fontWeight: 600 }}>Authority Portal</h2>
                        <p style={{ marginBottom: '30px', fontSize: '16px', opacity: 0.9 }}>
                            Secure access for authorized personnel to manage civic issues and community reports.
                        </p>
                        <ul style={{ listStyle: 'none', marginTop: '20px' }}>
                            <LoginFeatureItem icon={<Building2 size={20} />} text="Department-specific Dashboard" />
                            <LoginFeatureItem icon={<Shield size={20} />} text="End-to-end Encrypted Access" />
                            <LoginFeatureItem icon={<MapPinned size={20} />} text="Geospatial Issue Tracking" />
                            <LoginFeatureItem icon={<Award size={20} />} text="Resolution Analytics" />
                        </ul>
                    </div>

                    <div style={{ flex: 1, padding: '60px 40px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
                            <div style={{ display: 'inline-flex', padding: '10px', background: '#e0e7ff', borderRadius: '50%', marginBottom: '15px' }}>
                                <Shield size={32} color="#1e3c72" />
                            </div>
                            <h1 style={{ fontSize: '28px', color: 'var(--text-dark)', marginBottom: '10px' }}>Authority Sign In</h1>
                            <p style={{ color: 'var(--text-light)' }}>Only for authorized officials</p>
                        </div>

                        {error && (
                            <div style={{
                                backgroundColor: '#fee2e2', color: '#dc2626', padding: '12px',
                                borderRadius: '8px', marginBottom: '20px', display: 'flex',
                                alignItems: 'center', gap: '10px', fontSize: '14px'
                            }}>
                                <AlertCircle size={18} />
                                {error}
                            </div>
                        )}

                        <form onSubmit={handleSubmit}>
                            <div style={{ marginBottom: '25px' }}>
                                <label style={{ display: 'block', marginBottom: '8px', fontWeight: 500 }}>Official Email</label>
                                <div style={{ position: 'relative' }}>
                                    <Mail size={18} style={{ position: 'absolute', left: '15px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-light)' }} />
                                    <input
                                        type="email"
                                        className="form-control"
                                        placeholder="name@department.gov.in"
                                        required
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        style={{ paddingLeft: '45px' }}
                                    />
                                </div>
                            </div>

                            <div style={{ marginBottom: '25px' }}>
                                <label style={{ display: 'block', marginBottom: '8px', fontWeight: 500 }}>Password</label>
                                <div style={{ position: 'relative' }}>
                                    <Lock size={18} style={{ position: 'absolute', left: '15px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-light)' }} />
                                    <input
                                        type="password"
                                        className="form-control"
                                        placeholder="Enter secure password"
                                        required
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        style={{ paddingLeft: '45px' }}
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                className="btn"
                                disabled={isSubmitting}
                                style={{
                                    width: '100%', padding: '15px', fontWeight: 600,
                                    marginBottom: '25px', opacity: isSubmitting ? 0.7 : 1,
                                    cursor: isSubmitting ? 'not-allowed' : 'pointer',
                                    background: '#1e3c72', color: 'white', border: 'none', borderRadius: '8px'
                                }}
                            >
                                {isSubmitting ? 'Verifying...' : 'Access Portal'}
                            </button>

                            <div style={{ textAlign: 'center', color: 'var(--text-light)', fontSize: '14px' }}>
                                Not an official? <Link to="/login" style={{ color: '#1e3c72', textDecoration: 'none', fontWeight: 500 }}>Return to Public Login</Link>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default AuthorityLogin;
