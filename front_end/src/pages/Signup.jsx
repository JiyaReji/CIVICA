import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, User, MapPin, Shield, Award, MapPinned, Megaphone, Facebook, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const SignupFeatureItem = ({ icon, text }) => (
    <li style={{ marginBottom: '15px', display: 'flex', alignItems: 'center', gap: '10px' }}>
        <div style={{ background: 'rgba(255, 255, 255, 0.2)', width: '30px', height: '30px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {icon}
        </div>
        <span>{text}</span>
    </li>
);

const Signup = () => {
    const navigate = useNavigate();
    const { signup } = useAuth();
    const [error, setError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [formData, setFormData] = useState({
        username: '',
        firstName: '',
        lastName: '',
        email: '',
        password: '',
        confirmPassword: '',
        terms: false
    });

    const [passwordStrength, setPasswordStrength] = useState(0);
    const [passwordMatch, setPasswordMatch] = useState(true);

    useEffect(() => {
        const pass = formData.password;
        if (pass.length === 0) setPasswordStrength(0);
        else if (pass.length < 6) setPasswordStrength(33);
        else if (pass.length < 10) setPasswordStrength(66);
        else setPasswordStrength(100);
    }, [formData.password]);

    useEffect(() => {
        if (formData.confirmPassword) {
            setPasswordMatch(formData.password === formData.confirmPassword);
        } else {
            setPasswordMatch(true);
        }
    }, [formData.password, formData.confirmPassword]);

    const handleChange = (e) => {
        const { id, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [id]: type === 'checkbox' ? checked : value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!passwordMatch) return;

        setError('');
        setIsSubmitting(true);

        try {
            const username = formData.username || formData.email.split('@')[0];
            const full_name = `${formData.firstName} ${formData.lastName}`.trim();
            await signup(formData.email, formData.password, username, full_name);
            alert('Account created successfully! Please log in.');
            navigate('/login');
        } catch (err) {
            setError(err.message || 'Signup failed. Please try again.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <section style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '60px 0' }}>
            <div className="container" style={{ display: 'flex', justifyContent: 'center' }}>
                <div style={{
                    display: 'flex', maxWidth: '1100px', width: '100%',
                    background: 'var(--white)', borderRadius: '15px', overflow: 'hidden',
                    boxShadow: 'var(--shadow)'
                }}>
                    {/* Left panel - Info */}
                    <div style={{
                        flex: 1, background: 'linear-gradient(135deg, var(--primary-blue), var(--dark-blue))',
                        color: 'var(--white)', padding: '60px 40px', display: 'flex',
                        flexDirection: 'column', justifyContent: 'center'
                    }}>
                        <h2 style={{ fontSize: '32px', marginBottom: '20px', fontWeight: 600 }}>Join Civica Today</h2>
                        <p style={{ marginBottom: '30px', fontSize: '16px', opacity: 0.9 }}>
                            Create your account and start making a difference in your community.
                        </p>
                        <ul style={{ listStyle: 'none', marginTop: '20px' }}>
                            <SignupFeatureItem icon={<Shield size={20} />} text="Complete anonymity protection" />
                            <SignupFeatureItem icon={<Award size={20} />} text="Earn rewards for your contributions" />
                            <SignupFeatureItem icon={<MapPinned size={20} />} text="Track issues in your area" />
                            <SignupFeatureItem icon={<Megaphone size={20} />} text="Your voice reaches the right authorities" />
                        </ul>
                        <div style={{ background: 'rgba(255, 255, 255, 0.1)', padding: '20px', borderRadius: '10px', marginTop: '30px' }}>
                            <p style={{ fontStyle: 'italic', marginBottom: '10px' }}>
                                "Thanks to Civica, our neighborhood park got cleaned up in just 3 days."
                            </p>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'var(--white)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary-blue)', fontWeight: 'bold' }}>SM</div>
                                <div>
                                    <strong>Sarah M.</strong>
                                    <div style={{ fontSize: '12px', opacity: 0.8 }}>Community Member</div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Right panel - Form */}
                    <div style={{ flex: 1.2, padding: '60px 40px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
                            <h1 style={{ fontSize: '32px', color: 'var(--text-dark)', marginBottom: '10px' }}>Create Account</h1>
                            <p style={{ color: 'var(--text-light)' }}>Join thousands of community activists</p>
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
                            <div style={{ display: 'flex', gap: '15px' }}>
                                <div style={{ flex: 1, marginBottom: '20px' }}>
                                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: 500 }}>First Name</label>
                                    <div style={{ position: 'relative' }}>
                                        <User size={18} style={{ position: 'absolute', left: '15px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-light)' }} />
                                        <input type="text" id="firstName" className="form-control" placeholder="First" required value={formData.firstName} onChange={handleChange} style={{ paddingLeft: '45px' }} />
                                    </div>
                                </div>
                                <div style={{ flex: 1, marginBottom: '20px' }}>
                                    <label style={{ display: 'block', marginBottom: '8px', fontWeight: 500 }}>Last Name</label>
                                    <div style={{ position: 'relative' }}>
                                        <User size={18} style={{ position: 'absolute', left: '15px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-light)' }} />
                                        <input type="text" id="lastName" className="form-control" placeholder="Last" required value={formData.lastName} onChange={handleChange} style={{ paddingLeft: '45px' }} />
                                    </div>
                                </div>
                            </div>

                            <div style={{ marginBottom: '20px' }}>
                                <label style={{ display: 'block', marginBottom: '8px', fontWeight: 500 }}>Email Address</label>
                                <div style={{ position: 'relative' }}>
                                    <Mail size={18} style={{ position: 'absolute', left: '15px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-light)' }} />
                                    <input type="email" id="email" className="form-control" placeholder="email@example.com" required value={formData.email} onChange={handleChange} style={{ paddingLeft: '45px' }} />
                                </div>
                            </div>

                            <div style={{ marginBottom: '20px' }}>
                                <label style={{ display: 'block', marginBottom: '8px', fontWeight: 500 }}>Password</label>
                                <div style={{ position: 'relative' }}>
                                    <Lock size={18} style={{ position: 'absolute', left: '15px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-light)' }} />
                                    <input type="password" id="password" className="form-control" placeholder="Create password" required value={formData.password} onChange={handleChange} style={{ paddingLeft: '45px' }} />
                                </div>
                                <div style={{ marginTop: '8px', height: '5px', background: '#eee', borderRadius: '3px', overflow: 'hidden' }}>
                                    <div style={{ height: '100%', width: `${passwordStrength}%`, backgroundColor: passwordStrength < 40 ? '#ea4335' : passwordStrength < 70 ? '#fbbc05' : '#34a853', transition: 'width 0.3s' }}></div>
                                </div>
                            </div>

                            <div style={{ marginBottom: '20px' }}>
                                <label style={{ display: 'block', marginBottom: '8px', fontWeight: 500 }}>Confirm Password</label>
                                <div style={{ position: 'relative' }}>
                                    <Lock size={18} style={{ position: 'absolute', left: '15px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-light)' }} />
                                    <input type="password" id="confirmPassword" className="form-control" placeholder="Confirm password" required value={formData.confirmPassword} onChange={handleChange} style={{ paddingLeft: '45px' }} />
                                </div>
                                {!passwordMatch && <small style={{ color: '#ea4335' }}>Passwords do not match</small>}
                            </div>

                            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', marginBottom: '25px' }}>
                                <input type="checkbox" id="terms" required checked={formData.terms} onChange={handleChange} style={{ marginTop: '4px', width: '18px', height: '18px' }} />
                                <label htmlFor="terms" style={{ fontSize: '14px', color: 'var(--text-light)' }}>
                                    I agree to the <a href="#" style={{ color: 'var(--primary-blue)', textDecoration: 'none' }}>Terms of Service</a> and <a href="#" style={{ color: 'var(--primary-blue)', textDecoration: 'none' }}>Privacy Policy</a>.
                                </label>
                            </div>

                            <button
                                type="submit"
                                className="btn btn-primary"
                                disabled={!passwordMatch || !formData.terms || isSubmitting}
                                style={{
                                    width: '100%', padding: '15px', fontWeight: 600,
                                    opacity: (!passwordMatch || !formData.terms || isSubmitting) ? 0.7 : 1,
                                    cursor: isSubmitting ? 'not-allowed' : 'pointer'
                                }}
                            >
                                {isSubmitting ? 'Creating Account...' : 'Create Account'}
                            </button>

                            <div style={{ display: 'flex', alignItems: 'center', margin: '25px 0' }}>
                                <div style={{ flex: 1, height: '1px', background: '#ddd' }}></div>
                                <span style={{ padding: '0 15px', color: 'var(--text-light)', fontSize: '14px' }}>Or sign up with</span>
                                <div style={{ flex: 1, height: '1px', background: '#ddd' }}></div>
                            </div>

                            <div style={{ display: 'flex', gap: '15px', marginBottom: '30px' }}>
                                <button type="button" className="social-btn" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', padding: '12px', border: '1px solid #ddd', borderRadius: '8px', background: 'white' }}>
                                    <svg width="20" height="20" viewBox="0 0 24 24"><path fill="#EA4335" d="M12.48 10.92v3.28h7.84c-.24 1.84-.9 3.28-1.92 4.28-1.2 1.2-3.12 2.52-6.52 2.52-5.4 0-9.72-4.4-9.72-9.72s4.32-9.72 9.72-9.72c2.92 0 5.12 1.12 6.8 2.76l2.32-2.32C18.44 2.12 15.6 1 12.48 1 5.92 1 0 6.92 0 13.48S5.92 25.96 12.48 25.96c3.56 0 6.52-1.2 8.68-3.48 2.16-2.16 3.08-5.12 3.08-7.6 0-.68-.04-1.32-.16-1.96h-11.6z" /></svg>
                                    Google
                                </button>
                                <button type="button" className="social-btn" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', padding: '12px', border: '1px solid #ddd', borderRadius: '8px', background: 'white', color: '#4267B2' }}>
                                    <Facebook size={20} />
                                    Facebook
                                </button>
                            </div>

                            <div style={{ textAlign: 'center', color: 'var(--text-light)' }}>
                                Already have an account? <Link to="/login" style={{ color: 'var(--primary-blue)', textDecoration: 'none', fontWeight: 500 }}>Log in here</Link>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default Signup;
