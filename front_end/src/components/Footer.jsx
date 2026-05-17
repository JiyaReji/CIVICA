import React from 'react';
import { Facebook, Twitter, Instagram, Linkedin, Mail, Phone, MapPin, Shield, Heart } from 'lucide-react';

const Footer = () => {
    const currentYear = new Date().getFullYear();

    const footerLink = { color: '#b0b8c1', textDecoration: 'none', transition: 'color var(--transition-fast)', display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: 'var(--font-size-sm)' };
    const socialLink = { color: '#b0b8c1', transition: 'all var(--transition-fast)', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '36px', height: '36px', borderRadius: 'var(--radius-md)', background: 'rgba(255, 255, 255, 0.1)', textDecoration: 'none' };

    return (
        <footer style={{ backgroundColor: 'var(--gray-900)', color: 'var(--white)', marginTop: 'auto', borderTop: '1px solid rgba(255, 255, 255, 0.1)' }}>
            {/* Main footer */}
            <div className="container" style={{ padding: 'var(--space-16) var(--space-6)' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 'var(--space-12)', marginBottom: 'var(--space-12)' }}>
                    {/* Brand */}
                    <div style={{ animation: 'fadeIn var(--transition-base) ease-out' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-4)' }}>
                            <div style={{
                                width: '36px',
                                height: '36px',
                                borderRadius: 'var(--radius-lg)',
                                background: 'linear-gradient(135deg, var(--primary-blue), var(--accent-blue))',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: 'white'
                            }}>
                                <Shield size={20} />
                            </div>
                            <h3 style={{ fontSize: 'var(--font-size-xl)', fontWeight: 'var(--font-weight-bold)', margin: 0, fontFamily: 'var(--font-family-display)' }}>Civica</h3>
                        </div>
                        <p style={{ color: '#b0b8c1', fontSize: 'var(--font-size-sm)', lineHeight: 'var(--line-height-relaxed)', marginBottom: 'var(--space-5)' }}>
                            Empowering communities through technology and citizen engagement. Report issues, drive change, make a difference.
                        </p>
                        <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                            <a href="#" style={socialLink} onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(26, 115, 232, 0.3)'} onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)'}><Facebook size={18} /></a>
                            <a href="#" style={socialLink} onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(26, 115, 232, 0.3)'} onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)'}><Twitter size={18} /></a>
                            <a href="#" style={socialLink} onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(26, 115, 232, 0.3)'} onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)'}><Instagram size={18} /></a>
                            <a href="#" style={socialLink} onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(26, 115, 232, 0.3)'} onMouseLeave={(e) => e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)'}><Linkedin size={18} /></a>
                        </div>
                    </div>

                    {/* Product */}
                    <div style={{ animation: 'fadeIn var(--transition-base) ease-out 100ms both' }}>
                        <h4 style={{ fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-bold)', marginBottom: 'var(--space-4)', color: 'white', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Product</h4>
                        <ul style={{ listStyle: 'none', padding: 0 }}>
                            <li style={{ marginBottom: 'var(--space-3)' }}><a href="/" style={{ ...footerLink }} onMouseEnter={(e) => e.currentTarget.style.color = 'var(--primary-blue)'} onMouseLeave={(e) => e.currentTarget.style.color = '#b0b8c1'}>Home</a></li>
                            <li style={{ marginBottom: 'var(--space-3)' }}><a href="/map" style={{ ...footerLink }} onMouseEnter={(e) => e.currentTarget.style.color = 'var(--primary-blue)'} onMouseLeave={(e) => e.currentTarget.style.color = '#b0b8c1'}>Interactive Map</a></li>
                            <li style={{ marginBottom: 'var(--space-3)' }}><a href="/dashboard" style={{ ...footerLink }} onMouseEnter={(e) => e.currentTarget.style.color = 'var(--primary-blue)'} onMouseLeave={(e) => e.currentTarget.style.color = '#b0b8c1'}>Dashboard</a></li>
                            <li style={{ marginBottom: 'var(--space-3)' }}><a href="#" style={{ ...footerLink }} onMouseEnter={(e) => e.currentTarget.style.color = 'var(--primary-blue)'} onMouseLeave={(e) => e.currentTarget.style.color = '#b0b8c1'}>Features</a></li>
                        </ul>
                    </div>

                    {/* Company */}
                    <div style={{ animation: 'fadeIn var(--transition-base) ease-out 200ms both' }}>
                        <h4 style={{ fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-bold)', marginBottom: 'var(--space-4)', color: 'white', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Company</h4>
                        <ul style={{ listStyle: 'none', padding: 0 }}>
                            <li style={{ marginBottom: 'var(--space-3)' }}><a href="#" style={{ ...footerLink }} onMouseEnter={(e) => e.currentTarget.style.color = 'var(--primary-blue)'} onMouseLeave={(e) => e.currentTarget.style.color = '#b0b8c1'}>About Us</a></li>
                            <li style={{ marginBottom: 'var(--space-3)' }}><a href="#" style={{ ...footerLink }} onMouseEnter={(e) => e.currentTarget.style.color = 'var(--primary-blue)'} onMouseLeave={(e) => e.currentTarget.style.color = '#b0b8c1'}>Blog</a></li>
                            <li style={{ marginBottom: 'var(--space-3)' }}><a href="#" style={{ ...footerLink }} onMouseEnter={(e) => e.currentTarget.style.color = 'var(--primary-blue)'} onMouseLeave={(e) => e.currentTarget.style.color = '#b0b8c1'}>Press</a></li>
                            <li style={{ marginBottom: 'var(--space-3)' }}><a href="#" style={{ ...footerLink }} onMouseEnter={(e) => e.currentTarget.style.color = 'var(--primary-blue)'} onMouseLeave={(e) => e.currentTarget.style.color = '#b0b8c1'}>Careers</a></li>
                        </ul>
                    </div>

                    {/* Support */}
                    <div style={{ animation: 'fadeIn var(--transition-base) ease-out 300ms both' }}>
                        <h4 style={{ fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-bold)', marginBottom: 'var(--space-4)', color: 'white', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Support</h4>
                        <ul style={{ listStyle: 'none', padding: 0 }}>
                            <li style={{ marginBottom: 'var(--space-3)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                                <Mail size={16} style={{ color: 'var(--primary-blue)', flexShrink: 0 }} />
                                <a href="mailto:support@civica.com" style={{ ...footerLink, margin: 0 }}>support@civica.com</a>
                            </li>
                            <li style={{ marginBottom: 'var(--space-3)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                                <Phone size={16} style={{ color: 'var(--primary-blue)', flexShrink: 0 }} />
                                <a href="tel:+1555123456" style={{ ...footerLink, margin: 0 }}>+1 (555) 123-4567</a>
                            </li>
                            <li style={{ marginBottom: 'var(--space-3)', display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                                <MapPin size={16} style={{ color: 'var(--primary-blue)', flexShrink: 0 }} />
                                <span style={{ fontSize: 'var(--font-size-sm)', color: '#b0b8c1' }}>123 Community St</span>
                            </li>
                        </ul>
                    </div>
                </div>

                {/* Divider */}
                <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.1)', paddingTop: 'var(--space-8)', paddingBottom: 'var(--space-8)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-4)' }}>
                        <p style={{ fontSize: 'var(--font-size-sm)', color: '#8892a0', margin: 0 }}>
                            &copy; {currentYear} Civica. Making communities better, one report at a time.
                        </p>
                        <div style={{ display: 'flex', gap: 'var(--space-6)' }}>
                            <a href="#" style={{ ...footerLink, margin: 0 }} onMouseEnter={(e) => e.currentTarget.style.color = 'var(--primary-blue)'} onMouseLeave={(e) => e.currentTarget.style.color = '#b0b8c1'}>Privacy</a>
                            <a href="#" style={{ ...footerLink, margin: 0 }} onMouseEnter={(e) => e.currentTarget.style.color = 'var(--primary-blue)'} onMouseLeave={(e) => e.currentTarget.style.color = '#b0b8c1'}>Terms</a>
                            <a href="#" style={{ ...footerLink, margin: 0 }} onMouseEnter={(e) => e.currentTarget.style.color = 'var(--primary-blue)'} onMouseLeave={(e) => e.currentTarget.style.color = '#b0b8c1'}>Cookies</a>
                        </div>
                    </div>
                </div>

                {/* Powered by AI Badge */}
                <div style={{ textAlign: 'center', paddingTop: 'var(--space-6)', borderTop: '1px solid rgba(255, 255, 255, 0.05)' }}>
                    <span style={{ fontSize: 'var(--font-size-xs)', color: '#8892a0', display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: 'var(--font-weight-medium)' }}>
                        <span style={{ display: 'inline-block', width: '4px', height: '4px', borderRadius: '50%', background: 'rgba(26, 115, 232, 0.6)' }}></span>
                        Powered by AI & Community Intelligence
                    </span>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
