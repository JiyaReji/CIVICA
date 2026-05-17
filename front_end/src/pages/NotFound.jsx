import React from 'react';
import { Link } from 'react-router-dom';
import { Home, AlertTriangle, ArrowRight } from 'lucide-react';

const NotFound = () => {
    return (
        <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: 'calc(100vh - 72px)',
            padding: 'var(--space-8)',
            background: 'linear-gradient(135deg, var(--gray-50) 0%, var(--white) 100%)',
            animation: 'fadeIn var(--transition-slow) ease-out'
        }}>
            <div style={{
                textAlign: 'center',
                maxWidth: '600px',
                animation: 'slideUp var(--transition-slow) ease-out'
            }}>
                <div style={{
                    position: 'relative',
                    marginBottom: 'var(--space-12)',
                    display: 'flex',
                    justifyContent: 'center'
                }}>
                    <div style={{
                        fontSize: '120px',
                        fontWeight: 'var(--font-weight-bold)',
                        background: 'linear-gradient(135deg, var(--primary-blue), var(--accent-blue))',
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                        backgroundClip: 'text',
                        fontFamily: 'var(--font-family-display)',
                        animation: 'pulse 3s ease-in-out infinite',
                        letterSpacing: '-2px'
                    }}>
                        404
                    </div>
                    <div style={{
                        position: 'absolute',
                        top: '20%',
                        right: '10%',
                        animation: 'bounce 3s ease-in-out infinite'
                    }}>
                        <AlertTriangle size={40} color='var(--severity-medium)' />
                    </div>
                </div>

                <h1 style={{
                    fontSize: 'var(--font-size-4xl)',
                    fontWeight: 'var(--font-weight-bold)',
                    color: 'var(--text-primary)',
                    marginBottom: 'var(--space-4)',
                    fontFamily: 'var(--font-family-display)'
                }}>
                    Page Not Found
                </h1>

                <p style={{
                    fontSize: 'var(--font-size-lg)',
                    color: 'var(--text-secondary)',
                    marginBottom: 'var(--space-8)',
                    lineHeight: 'var(--line-height-relaxed)'
                }}>
                    Sorry, the page you're looking for doesn't exist or has been moved. Let's get you back on track.
                </p>

                <div style={{
                    display: 'flex',
                    gap: 'var(--space-4)',
                    justifyContent: 'center',
                    flexWrap: 'wrap',
                    marginBottom: 'var(--space-8)'
                }}>
                    <Link to="/">
                        <button className="btn btn-primary" style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 'var(--space-2)'
                        }}>
                            <Home size={18} />
                            Go Home
                        </button>
                    </Link>
                    <button className="btn btn-outline" onClick={() => window.history.back()} style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'var(--space-2)'
                    }}>
                        ← Go Back
                    </button>
                </div>

                <div style={{
                    padding: 'var(--space-6)',
                    borderRadius: 'var(--radius-lg)',
                    background: 'var(--gray-50)',
                    border: '1px solid var(--gray-200)',
                    marginTop: 'var(--space-8)'
                }}>
                    <p style={{
                        fontSize: 'var(--font-size-sm)',
                        color: 'var(--text-secondary)',
                        marginBottom: '0'
                    }}>
                        Need help? Contact our <a href="mailto:support@civica.com" style={{ color: 'var(--primary-blue)', fontWeight: 'var(--font-weight-semibold)' }}>support team</a>
                    </p>
                </div>
            </div>
        </div>
    );
};

export default NotFound;
