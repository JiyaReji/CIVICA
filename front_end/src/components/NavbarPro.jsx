import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Bell, Settings, LogOut, User as UserIcon, ChevronDown, Shield, Home, FileText, Map, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from './ThemeToggle';

const NavbarPro = () => {
  const { user, logout } = useAuth();
  const [showDropdown, setShowDropdown] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [notificationCount, setNotificationCount] = useState(3);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
        setShowNotifications(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/');
    setShowDropdown(false);
  };

  const isActive = (path) => location.pathname === path;

  const NavLink = ({ to, icon, label }) => (
    <Link
      to={to}
      style={{
        textDecoration: 'none',
        display: 'flex',
        alignItems: 'center',
        gap: 'var(--space-2)',
        padding: 'var(--space-2) var(--space-4)',
        borderRadius: 'var(--radius-md)',
        color: isActive(to) ? 'var(--primary-blue)' : 'var(--text-secondary)',
        fontWeight: isActive(to) ? 'var(--font-weight-semibold)' : 'var(--font-weight-medium)',
        fontSize: 'var(--font-size-sm)',
        transition: 'all var(--transition-fast)',
        position: 'relative',
        background: isActive(to) ? 'var(--primary-blue-light)' : 'transparent'
      }}
      onMouseEnter={(e) => {
        if (!isActive(to)) {
          e.currentTarget.style.background = 'var(--gray-100)';
          e.currentTarget.style.color = 'var(--text-primary)';
        }
      }}
      onMouseLeave={(e) => {
        if (!isActive(to)) {
          e.currentTarget.style.background = 'transparent';
          e.currentTarget.style.color = 'var(--text-secondary)';
        }
      }}
    >
      {icon}
      <span>{label}</span>
    </Link>
  );

  return (
    <header style={{
      backgroundColor: 'var(--white)',
      borderBottom: '1px solid rgba(0, 0, 0, 0.06)',
      position: 'sticky',
      top: 0,
      zIndex: 'var(--z-sticky)',
      backdropFilter: 'blur(10px)',
      background: 'rgba(255, 255, 255, 0.97)',
      boxShadow: '0 1px 3px rgba(0, 0, 0, 0.06)'
    }}>
      <div className="container">
        <nav style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: 'var(--space-3) 0',
          height: '72px'
        }}>
          {/* Logo */}
          <Link
            to="/"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-3)',
              fontSize: 'var(--font-size-xl)',
              fontWeight: 'var(--font-weight-bold)',
              color: 'var(--primary-blue)',
              textDecoration: 'none',
              transition: 'all var(--transition-fast)',
              fontFamily: 'var(--font-family-display)'
            }}
            onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.02)'}
            onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
          >
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: 'var(--radius-lg)',
              background: 'linear-gradient(135deg, var(--primary-blue), var(--accent-blue))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white',
              boxShadow: '0 4px 12px rgba(26, 115, 232, 0.2)',
              transition: 'all var(--transition-fast)'
            }}>
              <Shield size={22} />
            </div>
            <span>Civica</span>
          </Link>

          {/* Desktop Navigation Links */}
          <div style={{
            display: 'flex',
            gap: 'var(--space-2)',
            alignItems: 'center',
            flex: 1,
            justifyContent: 'center',
            margin: '0 var(--space-8)',
            '@media (max-width: 768px)': {
              display: 'none'
            }
          }}>
            <NavLink to="/" icon={<Home size={18} />} label="Home" />
            {user && (
              <>
                <NavLink to="/dashboard" icon={<FileText size={18} />} label="Dashboard" />
                <NavLink to="/map" icon={<Map size={18} />} label="Map" />
              </>
            )}
          </div>

          {/* Right Section */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--space-4)',
            '@media (max-width: 768px)': {
              gap: 'var(--space-2)'
            }
          }}>
            <ThemeToggle />

            {user && (
              <>
                {/* Notifications */}
                <div style={{ position: 'relative' }} ref={dropdownRef}>
                  <button
                    onClick={() => {
                      setShowNotifications(!showNotifications);
                      setShowDropdown(false);
                    }}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: '40px',
                      height: '40px',
                      borderRadius: 'var(--radius-lg)',
                      color: 'var(--text-secondary)',
                      transition: 'all var(--transition-fast)',
                      position: 'relative'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = 'var(--gray-100)';
                      e.currentTarget.style.color = 'var(--text-primary)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'transparent';
                      e.currentTarget.style.color = 'var(--text-secondary)';
                    }}
                  >
                    <Bell size={20} />
                    {notificationCount > 0 && (
                      <span style={{
                        position: 'absolute',
                        top: '6px',
                        right: '6px',
                        width: '20px',
                        height: '20px',
                        borderRadius: '50%',
                        background: 'var(--severity-critical)',
                        color: 'white',
                        fontSize: 'var(--font-size-xs)',
                        fontWeight: 'var(--font-weight-bold)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        animation: 'pulse 2s ease-in-out infinite'
                      }}>
                        {notificationCount}
                      </span>
                    )}
                  </button>

                  {showNotifications && (
                    <div style={{
                      position: 'absolute',
                      top: '100%',
                      right: 0,
                      marginTop: 'var(--space-2)',
                      width: '320px',
                      background: 'var(--white)',
                      borderRadius: 'var(--radius-lg)',
                      boxShadow: '0 10px 30px rgba(0, 0, 0, 0.12)',
                      border: '1px solid rgba(0, 0, 0, 0.06)',
                      zIndex: 1000,
                      animation: 'slideDown var(--transition-base) ease-out'
                    }}>
                      <div style={{ padding: 'var(--space-4)' }}>
                        <h4 style={{ fontSize: 'var(--font-size-sm)', fontWeight: 'var(--font-weight-bold)', marginBottom: 'var(--space-3)', color: 'var(--text-primary)' }}>Notifications</h4>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                          <div style={{ padding: 'var(--space-3)', borderRadius: 'var(--radius-md)', background: 'var(--primary-blue-light)', fontSize: 'var(--font-size-sm)' }}>
                            <p style={{ fontWeight: 'var(--font-weight-medium)', color: 'var(--primary-blue)', margin: 0 }}>Issue resolved</p>
                            <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--font-size-xs)', margin: '4px 0 0 0' }}>Your pothole report was fixed</p>
                          </div>
                          <div style={{ padding: 'var(--space-3)', borderRadius: 'var(--radius-md)', background: 'var(--gray-50)', fontSize: 'var(--font-size-sm)' }}>
                            <p style={{ fontWeight: 'var(--font-weight-medium)', color: 'var(--text-primary)', margin: 0 }}>New comment</p>
                            <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--font-size-xs)', margin: '4px 0 0 0' }}>Someone commented on your issue</p>
                          </div>
                        </div>
                        <button className="btn btn-outline" style={{ width: '100%', marginTop: 'var(--space-4)', fontSize: 'var(--font-size-sm)' }}>
                          View All
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* User Dropdown */}
                <div style={{ position: 'relative' }} ref={dropdownRef}>
                  <button
                    onClick={() => {
                      setShowDropdown(!showDropdown);
                      setShowNotifications(false);
                    }}
                    style={{
                      background: 'linear-gradient(135deg, var(--primary-blue), var(--accent-blue))',
                      border: 'none',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 'var(--space-2)',
                      padding: '0 var(--space-2)',
                      borderRadius: 'var(--radius-lg)',
                      color: 'white',
                      transition: 'all var(--transition-fast)',
                      boxShadow: '0 4px 12px rgba(26, 115, 232, 0.2)',
                      height: '40px',
                      fontWeight: 'var(--font-weight-medium)',
                      fontSize: 'var(--font-size-sm)',
                      '@media (max-width: 640px)': {
                        width: '40px',
                        padding: 0,
                        justifyContent: 'center'
                      }
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.boxShadow = '0 8px 16px rgba(26, 115, 232, 0.3)';
                      e.currentTarget.style.transform = 'translateY(-2px)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.boxShadow = '0 4px 12px rgba(26, 115, 232, 0.2)';
                      e.currentTarget.style.transform = 'translateY(0)';
                    }}
                  >
                    <UserIcon size={18} />
                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      {user?.username || 'User'}
                      <ChevronDown size={16} style={{ transition: 'transform var(--transition-fast)', transform: showDropdown ? 'rotate(180deg)' : 'rotate(0)' }} />
                    </span>
                  </button>

                  {showDropdown && (
                    <div style={{
                      position: 'absolute',
                      top: '100%',
                      right: 0,
                      marginTop: 'var(--space-2)',
                      width: '220px',
                      background: 'var(--white)',
                      borderRadius: 'var(--radius-lg)',
                      boxShadow: '0 10px 30px rgba(0, 0, 0, 0.12)',
                      border: '1px solid rgba(0, 0, 0, 0.06)',
                      zIndex: 1000,
                      animation: 'slideDown var(--transition-base) ease-out',
                      overflow: 'hidden'
                    }}>
                      <Link
                        to="/profile"
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 'var(--space-3)',
                          padding: 'var(--space-4)',
                          color: 'var(--text-primary)',
                          textDecoration: 'none',
                          transition: 'all var(--transition-fast)',
                          background: 'transparent',
                          cursor: 'pointer',
                          borderBottom: '1px solid rgba(0, 0, 0, 0.06)',
                          fontWeight: 'var(--font-weight-medium)',
                          fontSize: 'var(--font-size-sm)'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.background = 'var(--gray-50)'}
                        onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                        onClick={() => setShowDropdown(false)}
                      >
                        <UserIcon size={18} style={{ color: 'var(--primary-blue)' }} />
                        My Profile
                      </Link>
                      <button
                        onClick={handleLogout}
                        style={{
                          width: '100%',
                          padding: 'var(--space-4)',
                          border: 'none',
                          background: 'transparent',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 'var(--space-3)',
                          color: 'var(--severity-critical)',
                          transition: 'all var(--transition-fast)',
                          fontWeight: 'var(--font-weight-medium)',
                          fontSize: 'var(--font-size-sm)'
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.background = 'var(--gray-50)'}
                        onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                      >
                        <LogOut size={18} />
                        Log Out
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}

            {!user && (
              <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
                <Link to="/login">
                  <button className="btn btn-ghost" style={{ fontSize: 'var(--font-size-sm)' }}>
                    Sign In
                  </button>
                </Link>
                <Link to="/signup">
                  <button className="btn btn-primary" style={{ fontSize: 'var(--font-size-sm)' }}>
                    Sign Up
                  </button>
                </Link>
              </div>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
};

export default NavbarPro;
