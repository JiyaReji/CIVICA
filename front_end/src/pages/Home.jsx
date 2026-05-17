import React, { useEffect, useState } from 'react';
import { Shield, MapPinned, Bot, Award, MessageSquare, Upload, ArrowRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

const FeatureCard = ({ icon, title, description }) => (
    <div className="card" style={{
        padding: 'var(--space-8)',
        textAlign: 'center',
        transition: 'all var(--transition-base)',
        animation: 'fadeIn var(--transition-base) ease-out'
    }}
    onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-4px)';
        e.currentTarget.style.boxShadow = 'var(--shadow-lg)';
    }}
    onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'translateY(0)';
        e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
    }}
    >
        <div style={{
            width: '80px',
            height: '80px',
            backgroundColor: 'var(--primary-blue-light)',
            borderRadius: 'var(--radius-full)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto var(--space-5)',
            color: 'var(--primary-blue)',
            boxShadow: 'var(--shadow-sm)'
        }}>
            {icon}
        </div>
        <h3 style={{
            fontSize: 'var(--font-size-xl)',
            marginBottom: 'var(--space-3)',
            color: 'var(--text-primary)',
            fontWeight: 'var(--font-weight-semibold)'
        }}>{title}</h3>
        <p style={{
            color: 'var(--text-secondary)',
            fontSize: 'var(--font-size-base)',
            lineHeight: 'var(--line-height-relaxed)'
        }}>{description}</p>
    </div>
);

const Step = ({ number, title, description }) => (
    <div style={{
        textAlign: 'center',
        animation: 'fadeIn var(--transition-base) ease-out'
    }}>
        <div style={{
            width: '80px',
            height: '80px',
            backgroundColor: 'var(--primary-blue)',
            color: 'var(--white)',
            borderRadius: 'var(--radius-full)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 'var(--font-size-3xl)',
            fontWeight: 'var(--font-weight-bold)',
            margin: '0 auto var(--space-5)',
            boxShadow: 'var(--shadow-lg)',
            transition: 'all var(--transition-base)'
        }}
        onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'scale(1.1)';
            e.currentTarget.style.boxShadow = 'var(--shadow-xl)';
        }}
        onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'scale(1)';
            e.currentTarget.style.boxShadow = 'var(--shadow-lg)';
        }}
        >
            {number}
        </div>
        <h3 style={{
            fontSize: 'var(--font-size-xl)',
            marginBottom: 'var(--space-3)',
            fontWeight: 'var(--font-weight-semibold)',
            color: 'var(--text-primary)'
        }}>{title}</h3>
        <p style={{
            color: 'var(--text-secondary)',
            fontSize: 'var(--font-size-base)',
            lineHeight: 'var(--line-height-relaxed)'
        }}>{description}</p>
    </div>
);

const Home = () => {
    const [isLoaded, setIsLoaded] = useState(false);

    useEffect(() => {
        // Simulate loading for the splash effect if needed, otherwise just show content
        setIsLoaded(true);
    }, []);

    return (
        <div className="home-page">
            {/* Hero Section */}
            <section style={{
                background: 'linear-gradient(135deg, var(--primary-blue) 0%, var(--accent-blue) 50%, var(--primary-blue-dark) 100%)',
                color: 'var(--white)',
                padding: 'var(--space-20) 0',
                textAlign: 'center',
                position: 'relative',
                overflow: 'hidden'
            }}>
                <div style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'url("data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=\'%23ffffff\' fill-opacity=\'0.05\'%3E%3Cpath d=\'M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")',
                    opacity: 0.1
                }} />
                <div className="container" style={{ position: 'relative', zIndex: 1 }}>
                    <div style={{ maxWidth: '900px', margin: '0 auto', animation: 'fadeIn var(--transition-slow) ease-out' }}>
                        <h1 style={{
                            fontSize: 'var(--font-size-5xl)',
                            marginBottom: 'var(--space-5)',
                            fontWeight: 'var(--font-weight-bold)',
                            lineHeight: 'var(--line-height-tight)'
                        }}>
                            Report Civic Issues.<br />Make Your Community Better.
                        </h1>
                        <p style={{
                            fontSize: 'var(--font-size-xl)',
                            marginBottom: 'var(--space-8)',
                            opacity: 0.95,
                            lineHeight: 'var(--line-height-relaxed)',
                            maxWidth: '700px',
                            marginLeft: 'auto',
                            marginRight: 'auto'
                        }}>
                            Anonymously report problems in your community and help get them resolved quickly.
                            Your identity is protected while your voice makes a difference.
                        </p>
                        <div style={{
                            display: 'flex',
                            justifyContent: 'center',
                            gap: 'var(--space-4)',
                            flexWrap: 'wrap'
                        }}>
                            <Link to="/dashboard">
                                <button className="btn btn-primary" style={{
                                    backgroundColor: 'var(--white)',
                                    color: 'var(--primary-blue)',
                                    padding: 'var(--space-4) var(--space-8)',
                                    fontSize: 'var(--font-size-lg)',
                                    fontWeight: 'var(--font-weight-semibold)',
                                    boxShadow: 'var(--shadow-lg)'
                                }}>
                                    Report an Issue
                                </button>
                            </Link>
                            <Link to="/map">
                                <button className="btn" style={{
                                    color: 'var(--white)',
                                    borderColor: 'rgba(255, 255, 255, 0.5)',
                                    border: '2px solid rgba(255, 255, 255, 0.5)',
                                    padding: 'var(--space-4) var(--space-8)',
                                    fontSize: 'var(--font-size-lg)',
                                    fontWeight: 'var(--font-weight-semibold)',
                                    background: 'rgba(255, 255, 255, 0.1)',
                                    backdropFilter: 'blur(10px)'
                                }}>
                                    View Reports
                                </button>
                            </Link>
                        </div>
                    </div>
                </div>
            </section>

            {/* Features Section */}
            <section style={{
                padding: 'var(--space-20) 0',
                backgroundColor: 'var(--white)'
            }}>
                <div className="container">
                    <div className="section-title" style={{ marginBottom: 'var(--space-12)' }}>
                        <h2 style={{
                            fontSize: 'var(--font-size-4xl)',
                            fontWeight: 'var(--font-weight-bold)',
                            color: 'var(--text-primary)',
                            marginBottom: 'var(--space-4)'
                        }}>Our Services</h2>
                        <p style={{
                            fontSize: 'var(--font-size-lg)',
                            color: 'var(--text-secondary)',
                            maxWidth: '600px',
                            margin: '0 auto'
                        }}>We provide a comprehensive platform for civic issue reporting and resolution</p>
                    </div>
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
                        gap: 'var(--space-6)'
                    }}>
                        <FeatureCard
                            icon={<Shield size={32} />}
                            title="Anonymous Reporting"
                            description="Your identity remains protected. Reports are forwarded to authorities under our platform's name, not yours."
                        />
                        <FeatureCard
                            icon={<MapPinned size={32} />}
                            title="Interactive Map"
                            description="View all reported issues on an interactive map with real-time updates on resolution progress."
                        />
                        <FeatureCard
                            icon={<Bot size={32} />}
                            title="AI-Powered Analysis"
                            description="Our system automatically categorizes and forwards issues to the appropriate authorities."
                        />
                        <FeatureCard
                            icon={<Award size={32} />}
                            title="Reward System"
                            description="Earn rewards for reporting issues and helping resolve community problems when logged in."
                        />
                        <FeatureCard
                            icon={<MessageSquare size={32} />}
                            title="Community Engagement"
                            description="Comment on issues, participate in polls, and track resolution progress in real-time."
                        />
                        <FeatureCard
                            icon={<Upload size={32} />}
                            title="Multi-Format Reports"
                            description="Submit reports with text, images, videos, or voice recordings for comprehensive issue documentation."
                        />
                    </div>
                </div>
            </section>

            {/* How It Works Section */}
            <section style={{
                padding: 'var(--space-20) 0',
                backgroundColor: 'var(--gray-50)'
            }}>
                <div className="container">
                    <div className="section-title" style={{ marginBottom: 'var(--space-12)' }}>
                        <h2 style={{
                            fontSize: 'var(--font-size-4xl)',
                            fontWeight: 'var(--font-weight-bold)',
                            color: 'var(--text-primary)',
                            marginBottom: 'var(--space-4)'
                        }}>How It Works</h2>
                        <p style={{
                            fontSize: 'var(--font-size-lg)',
                            color: 'var(--text-secondary)',
                            maxWidth: '600px',
                            margin: '0 auto'
                        }}>Simple steps to report and resolve community issues</p>
                    </div>
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                        gap: 'var(--space-8)',
                        maxWidth: '1200px',
                        margin: '0 auto'
                    }}>
                        <Step number="1" title="Report an Issue" description="Upload text, images, videos, or voice recordings describing the problem you've observed." />
                        <Step number="2" title="AI Analysis" description="Our system automatically categorizes the issue and forwards it to the appropriate authorities." />
                        <Step number="3" title="Track Progress" description="Monitor resolution status through community polls, comments, and official updates." />
                        <Step number="4" title="Earn Rewards" description="Get recognized and earn rewards when issues you reported or helped resolve are completed." />
                    </div>
                </div>
            </section>

            {/* CTA Section */}
            <section style={{
                padding: 'var(--space-20) 0',
                background: 'linear-gradient(135deg, var(--primary-blue) 0%, var(--accent-blue) 50%, var(--primary-blue-dark) 100%)',
                color: 'var(--white)',
                textAlign: 'center',
                position: 'relative',
                overflow: 'hidden'
            }}>
                <div style={{
                    position: 'absolute',
                    inset: 0,
                    background: 'url("data:image/svg+xml,%3Csvg width=\'60\' height=\'60\' viewBox=\'0 0 60 60\' xmlns=\'http://www.w3.org/2000/svg\'%3E%3Cg fill=\'none\' fill-rule=\'evenodd\'%3E%3Cg fill=\'%23ffffff\' fill-opacity=\'0.05\'%3E%3Cpath d=\'M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")',
                    opacity: 0.1
                }} />
                <div className="container" style={{ position: 'relative', zIndex: 1 }}>
                    <h2 style={{
                        fontSize: 'var(--font-size-4xl)',
                        marginBottom: 'var(--space-4)',
                        fontWeight: 'var(--font-weight-bold)'
                    }}>Ready to Make a Difference?</h2>
                    <p style={{
                        fontSize: 'var(--font-size-lg)',
                        maxWidth: '700px',
                        margin: '0 auto var(--space-8)',
                        opacity: 0.95,
                        lineHeight: 'var(--line-height-relaxed)'
                    }}>
                        Join thousands of community members who are already using Civica to improve their neighborhoods.
                    </p>
                    <Link to="/dashboard">
                        <button className="btn btn-primary" style={{
                            backgroundColor: 'var(--white)',
                            color: 'var(--primary-blue)',
                            padding: 'var(--space-4) var(--space-8)',
                            fontSize: 'var(--font-size-lg)',
                            fontWeight: 'var(--font-weight-semibold)',
                            boxShadow: 'var(--shadow-xl)'
                        }}>
                            Get Started Today
                        </button>
                    </Link>
                </div>
            </section>
        </div>
    );
};

export default Home;
