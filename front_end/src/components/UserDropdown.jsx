import React, { useState, useRef, useEffect } from 'react';
import { User, Settings, LogOut, Shield } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import UserAvatar from './UserAvatar';

/**
 * Professional User Dropdown Menu
 * Displays user profile options with smooth animations
 */
const UserDropdown = () => {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef(null);
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const menuItems = [
        {
            icon: User,
            label: 'Profile',
            onClick: () => {
                navigate('/profile');
                setIsOpen(false);
            }
        },
        {
            icon: Settings,
            label: 'Settings',
            onClick: () => {
                // Navigate to settings when implemented
                setIsOpen(false);
            }
        },
        {
            divider: true
        },
        {
            icon: LogOut,
            label: 'Logout',
            onClick: handleLogout,
            danger: true
        }
    ];

    return (
        <div className="dropdown" ref={dropdownRef}>
            <button
                className="btn btn-ghost btn-icon flex items-center gap-2"
                onClick={() => setIsOpen(!isOpen)}
                style={{ padding: '0.5rem' }}
            >
                <UserAvatar user={user} size="sm" />
                {user?.is_authority && (
                    <Shield size={14} className="text-warning" style={{ marginLeft: '-8px', marginTop: '16px' }} />
                )}
            </button>

            <div className={`dropdown-menu ${isOpen ? 'active' : ''}`}>
                <div style={{ padding: 'var(--spacing-2)', borderBottom: '1px solid var(--border-primary)' }}>
                    <div className="flex items-center gap-2 mb-1">
                        <UserAvatar user={user} size="md" />
                        <div>
                            <div className="font-semibold text-sm" style={{ color: 'var(--text-primary)' }}>
                                {user?.full_name || user?.username || 'User'}
                            </div>
                            <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                                {user?.email || ''}
                            </div>
                        </div>
                    </div>
                    {user?.is_authority && (
                        <span className="badge badge-warning text-xs mt-2">
                            <Shield size={12} /> Authority
                        </span>
                    )}
                </div>

                {menuItems.map((item, index) => {
                    if (item.divider) {
                        return <div key={index} className="dropdown-divider" />;
                    }

                    const Icon = item.icon;
                    return (
                        <button
                            key={index}
                            className="dropdown-item"
                            onClick={item.onClick}
                            style={{
                                color: item.danger ? 'var(--color-critical)' : 'var(--text-primary)',
                                width: '100%',
                                textAlign: 'left'
                            }}
                        >
                            <Icon size={16} />
                            <span>{item.label}</span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
};

export default UserDropdown;
