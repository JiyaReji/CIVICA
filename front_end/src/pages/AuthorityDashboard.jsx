import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { API_ENDPOINTS, apiClient } from '../services/api';
import {
    LayoutDashboard,
    FileText,
    CheckCircle,
    Clock,
    AlertTriangle,
    MapPin,
    TrendingUp,
    LogOut,
    ChevronRight,
    Search,
    Filter
} from 'lucide-react';

const AuthorityDashboard = () => {
    const { user, logout } = useAuth();
    const [stats, setStats] = useState(null);
    const [issues, setIssues] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('All');
    const [selectedIssue, setSelectedIssue] = useState(null);
    const [isUpdating, setIsUpdating] = useState(false);

    useEffect(() => {
        fetchDashboardData();
    }, []);

    const fetchDashboardData = async () => {
        try {
            const [statsRes, issuesRes] = await Promise.all([
                apiClient.get(API_ENDPOINTS.AUTHORITY_STATS),
                apiClient.get(API_ENDPOINTS.AUTHORITY_DASHBOARD)
            ]);

            setStats(statsRes.data);
            setIssues(issuesRes.data);
        } catch (err) {
            console.error('Failed to fetch dashboard data:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleStatusUpdate = async (issueId, newStatus) => {
        if (isUpdating) return;
        setIsUpdating(true);
        try {
            const params = new URLSearchParams();
            params.append('status', newStatus);
            await apiClient.patch(API_ENDPOINTS.POST_UPDATE_STATUS(issueId), params);

            await fetchDashboardData();
            if (selectedIssue && selectedIssue.id === issueId) {
                // Update modal view too
                setSelectedIssue(prev => ({ ...prev, status: newStatus }));
            }
        } catch (err) {
            alert('Failed to update status: ' + (err.message || 'Check connection'));
        } finally {
            setIsUpdating(false);
        }
    };

    const filteredIssues = issues.filter(issue => {
        if (filter === 'All') return true;
        return issue.status === filter;
    });

    if (loading) {
        return (
            <div className="container" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '80vh' }}>
                <div className="spinner"></div>
            </div>
        );
    }

    return (
        <div className="container" style={{ padding: '40px 20px', maxWidth: '1200px' }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
                <div>
                    <h1 style={{ fontSize: '32px', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '8px', letterSpacing: '-0.025em' }}>
                        {stats?.department_name || 'Authority'} Dashboard
                    </h1>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '16px' }}>
                        Welcome back, <span style={{ fontWeight: '600', color: 'var(--primary-blue)' }}>{user?.username}</span>. Managing civic reports for your department.
                    </p>
                </div>
                <button
                    onClick={logout}
                    className="btn btn-outline"
                    style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 20px', borderRadius: '12px' }}
                >
                    <LogOut size={18} />
                    Logout
                </button>
            </div>

            {/* Stats Grid */}
            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                gap: '24px',
                marginBottom: '40px'
            }}>
                <StatCard
                    title="Total Assigned"
                    value={stats?.total_department_issues || 0}
                    icon={<FileText size={24} />}
                    color="var(--primary-blue)"
                    bg="rgba(52, 152, 219, 0.1)"
                />
                <StatCard
                    title="Pending Action"
                    value={stats?.pending_department_issues || 0}
                    icon={<Clock size={24} />}
                    color="var(--severity-warning)"
                    bg="rgba(241, 196, 15, 0.1)"
                />
                <StatCard
                    title="Resolved"
                    value={stats?.resolved_department_issues || 0}
                    icon={<CheckCircle size={24} />}
                    color="var(--severity-low)"
                    bg="rgba(46, 204, 113, 0.1)"
                />
                <StatCard
                    title="Resolution Rate"
                    value={`${stats?.resolution_rate || 0}%`}
                    icon={<TrendingUp size={24} />}
                    color="var(--accent-blue)"
                    bg="rgba(155, 89, 182, 0.1)"
                />
            </div>

            {/* Content Area */}
            <div style={{ background: 'white', borderRadius: '24px', boxShadow: 'var(--shadow-md)', overflow: 'hidden', border: '1px solid var(--gray-100)' }}>
                <div style={{
                    padding: '24px 32px',
                    borderBottom: '1px solid var(--gray-100)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    background: '#fcfcfe'
                }}>
                    <h2 style={{ fontSize: '20px', fontWeight: '700', color: 'var(--text-primary)' }}>Assigned Complaints</h2>
                    <div style={{ display: 'flex', gap: '12px' }}>
                        <select
                            value={filter}
                            onChange={(e) => setFilter(e.target.value)}
                            style={{
                                padding: '8px 16px',
                                borderRadius: '10px',
                                border: '1px solid var(--gray-200)',
                                fontSize: '14px',
                                fontWeight: '500',
                                outline: 'none',
                                cursor: 'pointer'
                            }}
                        >
                            <option value="All">All Status</option>
                            <option value="Pending">Pending</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Resolved">Resolved</option>
                        </select>
                    </div>
                </div>

                <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead style={{ background: 'var(--gray-50)', borderBottom: '1px solid var(--gray-100)' }}>
                            <tr>
                                <th style={tableHeaderStyle}>Issue Details</th>
                                <th style={tableHeaderStyle}>Location</th>
                                <th style={tableHeaderStyle}>Priority</th>
                                <th style={tableHeaderStyle}>Status</th>
                                <th style={tableHeaderStyle}>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredIssues.length > 0 ? filteredIssues.map(issue => (
                                <tr key={issue.id} style={{ borderBottom: '1px solid var(--gray-50)', transition: 'background 0.2s' }} className="hover-row">
                                    <td style={tableCellStyle}>
                                        <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                                            {issue.image_url ? (
                                                <img
                                                    src={`/${issue.image_url}`}
                                                    alt="Issue"
                                                    style={{ width: '48px', height: '48px', borderRadius: '12px', objectFit: 'cover' }}
                                                />
                                            ) : (
                                                <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'var(--gray-100)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                    <FileText size={20} color="var(--gray-400)" />
                                                </div>
                                            )}
                                            <div>
                                                <div style={{ fontWeight: '600', color: 'var(--text-primary)', fontSize: '15px', marginBottom: '4px' }}>{issue.issue_type}</div>
                                                <div style={{ fontSize: '13px', color: 'var(--text-tertiary)', maxWidth: '200px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                                    #{issue.id} • {new Date(issue.created_at).toLocaleDateString()}
                                                </div>
                                            </div>
                                        </div>
                                    </td>
                                    <td style={tableCellStyle}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '14px', color: 'var(--text-secondary)' }}>
                                            <MapPin size={14} />
                                            <span style={{ maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis' }}>{issue.address || 'Location Unknown'}</span>
                                        </div>
                                    </td>
                                    <td style={tableCellStyle}>
                                        <span style={{
                                            padding: '4px 12px',
                                            borderRadius: '20px',
                                            fontSize: '12px',
                                            fontWeight: '700',
                                            textTransform: 'uppercase',
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            gap: '4px',
                                            background: getPriorityColor(issue.urgency_level).bg,
                                            color: getPriorityColor(issue.urgency_level).text
                                        }}>
                                            {issue.urgency_level || 'Normal'}
                                        </span>
                                    </td>
                                    <td style={tableCellStyle}>
                                        <span style={{
                                            padding: '6px 12px',
                                            borderRadius: '8px',
                                            fontSize: '13px',
                                            fontWeight: '600',
                                            background: getStatusStyle(issue.status).bg,
                                            color: getStatusStyle(issue.status).text
                                        }}>
                                            {issue.status}
                                        </span>
                                    </td>
                                    <td style={tableCellStyle}>
                                        <button
                                            onClick={() => setSelectedIssue(issue)}
                                            style={{
                                                background: 'var(--primary-blue-light)',
                                                border: 'none',
                                                color: 'var(--primary-blue)',
                                                fontWeight: '700',
                                                cursor: 'pointer',
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '6px',
                                                fontSize: '13px',
                                                padding: '8px 16px',
                                                borderRadius: '10px',
                                                transition: 'all 0.2s'
                                            }}
                                            onMouseEnter={(e) => e.currentTarget.style.background = '#e1f0fa'}
                                            onMouseLeave={(e) => e.currentTarget.style.background = 'var(--primary-blue-light)'}
                                        >
                                            Review <ChevronRight size={16} />
                                        </button>
                                    </td>
                                </tr>
                            )) : (
                                <tr>
                                    <td colSpan="5" style={{ padding: '60px', textAlign: 'center', color: 'var(--text-tertiary)' }}>
                                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
                                            <LayoutDashboard size={48} opacity={0.2} />
                                            <p>No issues found for your department.</p>
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Issue Detail Modal */}
            {selectedIssue && (
                <div style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'rgba(0,0,0,0.6)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 2000,
                    padding: '20px',
                    backdropFilter: 'blur(4px)'
                }} onClick={() => setSelectedIssue(null)}>
                    <div style={{
                        background: 'white',
                        borderRadius: '24px',
                        width: '100%',
                        maxWidth: '800px',
                        maxHeight: '90vh',
                        overflowY: 'auto',
                        padding: '40px',
                        position: 'relative',
                        boxShadow: 'var(--shadow-xl)'
                    }} onClick={e => e.stopPropagation()}>
                        <button
                            onClick={() => setSelectedIssue(null)}
                            style={{ position: 'absolute', top: '24px', right: '24px', border: 'none', background: 'none', cursor: 'pointer', color: 'var(--text-tertiary)' }}
                        >
                            <LogOut size={24} style={{ transform: 'rotate(180deg)' }} />
                        </button>

                        <div style={{ display: 'flex', gap: '32px', marginBottom: '32px' }}>
                            {selectedIssue.image_url ? (
                                <img
                                    src={`/${selectedIssue.image_url}`}
                                    style={{ width: '200px', height: '200px', borderRadius: '20px', objectFit: 'cover' }}
                                    alt="Selected Issue"
                                />
                            ) : (
                                <div style={{ width: '200px', height: '200px', borderRadius: '20px', background: 'var(--gray-50)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <FileText size={64} color="var(--gray-300)" />
                                </div>
                            )}
                            <div style={{ flex: 1 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                                    <h2 style={{ fontSize: '28px', fontWeight: '800', color: 'var(--text-primary)' }}>{selectedIssue.issue_type}</h2>
                                    <span style={{
                                        padding: '6px 16px',
                                        borderRadius: '12px',
                                        fontSize: '14px',
                                        fontWeight: '700',
                                        background: getStatusStyle(selectedIssue.status).bg,
                                        color: getStatusStyle(selectedIssue.status).text
                                    }}>
                                        {selectedIssue.status}
                                    </span>
                                </div>
                                <div style={{ display: 'flex', gap: '12px', color: 'var(--text-tertiary)', fontSize: '14px', marginBottom: '24px' }}>
                                    <MapPin size={16} /> {selectedIssue.address}
                                </div>

                                <div style={{ background: 'var(--gray-50)', padding: '20px', borderRadius: '16px', border: '1px dashed var(--gray-200)' }}>
                                    <h4 style={{ fontSize: '12px', textTransform: 'uppercase', color: 'var(--text-tertiary)', marginBottom: '8px', fontWeight: '700' }}>Official Draft</h4>
                                    <p style={{ fontSize: '15px', color: 'var(--text-primary)', lineHeight: '1.6', whiteSpace: 'pre-wrap' }}>
                                        {selectedIssue.complaint_text || selectedIssue.description}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div style={{ borderTop: '1px solid var(--gray-100)', paddingTop: '32px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                                <h4 style={{ fontSize: '14px', fontWeight: '700', color: 'var(--text-secondary)', marginBottom: '12px' }}>Update Status</h4>
                                <div style={{ display: 'flex', gap: '12px' }}>
                                    <button
                                        disabled={isUpdating || selectedIssue.status === 'Pending'}
                                        onClick={() => handleStatusUpdate(selectedIssue.id, 'Pending')}
                                        style={{ ...actionButtonStyle, background: '#fff4e6', color: '#d9480f', opacity: selectedIssue.status === 'Pending' ? 0.5 : 1 }}
                                    >
                                        Pending
                                    </button>
                                    <button
                                        disabled={isUpdating || selectedIssue.status === 'In Progress'}
                                        onClick={() => handleStatusUpdate(selectedIssue.id, 'In Progress')}
                                        style={{ ...actionButtonStyle, background: '#e7f5ff', color: '#1971c2', opacity: selectedIssue.status === 'In Progress' ? 0.5 : 1 }}
                                    >
                                        In Progress
                                    </button>
                                    <button
                                        disabled={isUpdating || selectedIssue.status === 'Resolved'}
                                        onClick={() => handleStatusUpdate(selectedIssue.id, 'Resolved')}
                                        style={{ ...actionButtonStyle, background: '#ebfbee', color: '#2f9e44', opacity: selectedIssue.status === 'Resolved' ? 0.5 : 1 }}
                                    >
                                        Resolved
                                    </button>
                                </div>
                            </div>
                            <button
                                onClick={() => setSelectedIssue(null)}
                                className="btn btn-primary"
                                style={{ padding: '12px 32px', borderRadius: '14px' }}
                            >
                                Done
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

const actionButtonStyle = {
    padding: '10px 16px',
    borderRadius: '12px',
    fontSize: '13px',
    fontWeight: '750',
    border: 'none',
    cursor: 'pointer',
    transition: 'all 0.2s'
};

const StatCard = ({ title, value, icon, color, bg }) => (
    <div style={{
        background: 'white',
        padding: '24px',
        borderRadius: '24px',
        boxShadow: 'var(--shadow-sm)',
        border: '1px solid var(--gray-100)',
        display: 'flex',
        alignItems: 'center',
        gap: '20px'
    }}>
        <div style={{
            width: '60px',
            height: '60px',
            borderRadius: '20px',
            background: bg,
            color: color,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
        }}>
            {icon}
        </div>
        <div>
            <p style={{ fontSize: '14px', color: 'var(--text-tertiary)', fontWeight: '600', marginBottom: '4px' }}>{title}</p>
            <h3 style={{ fontSize: '28px', fontWeight: '800', color: 'var(--text-primary)' }}>{value}</h3>
        </div>
    </div>
);

const tableHeaderStyle = {
    padding: '16px 32px',
    textAlign: 'left',
    fontSize: '13px',
    fontWeight: '700',
    color: 'var(--text-tertiary)',
    textTransform: 'uppercase',
    letterSpacing: '0.05em'
};

const tableCellStyle = {
    padding: '20px 32px',
    fontSize: '14px'
};

const getStatusStyle = (status) => {
    switch (status) {
        case 'Pending': return { bg: '#fff4e6', text: '#d9480f' };
        case 'In Progress': return { bg: '#e7f5ff', text: '#1971c2' };
        case 'Resolved': return { bg: '#ebfbee', text: '#2f9e44' };
        default: return { bg: 'var(--gray-100)', text: 'var(--text-secondary)' };
    }
};

const getPriorityColor = (urgency) => {
    const u = urgency?.toLowerCase();
    if (u === 'critical') return { bg: '#fff5f5', text: '#fa5252' };
    if (u === 'high') return { bg: '#fff9db', text: '#f08c00' };
    return { bg: '#f8f9fa', text: '#495057' };
};

export default AuthorityDashboard;
