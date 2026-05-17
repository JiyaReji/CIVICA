import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Share2, LogOut, User as UserIcon, Bell, Settings, ChevronDown, MapPin, Home, FileText, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from './ThemeToggle';

const Navbar = () => {
  const { user, logout } = useAuth();
  const [showDropdown, setShowDropdown] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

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

  return (
    <header style={{
      backgroundColor: 'var(--white)',
      boxShadow: 'var(--shadow-sm)',
      position: 'sticky',
      top: 0,
      zIndex: 'var(--z-sticky)',
      borderBottom: '1px solid var(--gray-200)',
      backdropFilter: 'blur(10px)',
      background: 'rgba(255, 255, 255, 0.95)'
    }}>
      <div className="container">
        <nav style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: 'var(--space-4) 0',
          height: '72px'
        }}>
          {/* Logo */}
          <Link
            to="/"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-3)',
              fontSize: 'var(--font-size-2xl)',
              fontWeight: 'var(--font-weight-bold)',
              color: 'var(--primary-blue)',
              textDecoration: 'none',
              transition: 'transform var(--transition-fast)'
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
              boxShadow: 'var(--shadow-sm)'
            }}>
              <Shield size={22} />
            </div>
            <span>Civica</span>
          </Link>

          {/* Navigation Links */}
          <div style={{
            display: 'flex',
            gap: 'var(--space-8)',
            alignItems: 'center',
            flex: 1,
            justifyContent: 'center',
            margin: '0 var(--space-8)'
          }}>
            <Link
              to="/"
              style={{
                textDecoration: 'none',
                color: 'var(--text-secondary)',
                fontWeight: 'var(--font-weight-medium)',
                fontSize: 'var(--font-size-base)',
                padding: 'var(--space-2) var(--space-3)',
                borderRadius: 'var(--radius-md)',
                transition: 'all var(--transition-fast)',
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-2)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.color = 'var(--primary-blue)';
                e.currentTarget.style.background = 'var(--primary-blue-light)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.color = 'var(--text-secondary)';
                e.currentTarget.style.background = 'transparent';
              }}
            >
              <Home size={18} />
              Home
            </Link>
            {user && (
              <Link
                to={user.role === 'authority' ? "/authority/dashboard" : "/dashboard"}
                style={{
                  textDecoration: 'none',
                  color: 'var(--text-secondary)',
                  fontWeight: 'var(--font-weight-medium)',
                  fontSize: 'var(--font-size-base)',
                  padding: 'var(--space-2) var(--space-3)',
                  borderRadius: 'var(--radius-md)',
                  transition: 'all var(--transition-fast)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'var(--space-2)'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = 'var(--primary-blue)';
                  e.currentTarget.style.background = 'var(--primary-blue-light)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = 'var(--text-secondary)';
                  e.currentTarget.style.background = 'transparent';
                }}
              >
                {user.role === 'authority' ? <Shield size={18} /> : <FileText size={18} />}
                {user.role === 'authority' ? 'Authority Portal' : 'Dashboard'}
              </Link>
            )}
              <Link
                to="/map"
                style={{
                  textDecoration: 'none',
                  color: 'var(--text-secondary)',
                  fontWeight: 'var(--font-weight-medium)',
                  fontSize: 'var(--font-size-base)',
                  padding: 'var(--space-2) var(--space-3)',
                  borderRadius: 'var(--radius-md)',
                  transition: 'all var(--transition-fast)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'var(--space-2)'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = 'var(--primary-blue)';
                  e.currentTarget.style.background = 'var(--primary-blue-light)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = 'var(--text-secondary)';
                  e.currentTarget.style.background = 'transparent';
                }}
              >
                <MapPin size={18} />
                Map
              </Link>
            {(!user || user.role !== 'authority') && (
              <Link
                to="/profile"
                style={{
                  textDecoration: 'none',
                  color: 'var(--text-secondary)',
                  fontWeight: 'var(--font-weight-medium)',
                  fontSize: 'var(--font-size-base)',
                  padding: 'var(--space-2) var(--space-3)',
                  borderRadius: 'var(--radius-md)',
                  transition: 'all var(--transition-fast)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'var(--space-2)'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.color = 'var(--primary-blue)';
                  e.currentTarget.style.background = 'var(--primary-blue-light)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.color = 'var(--text-secondary)';
                  e.currentTarget.style.background = 'transparent';
                }}
              >
                <UserIcon size={18} />
                Profile
              </Link>
            )}
          </div>

          {/* Right Side Actions */}
          <div style={{
            display: 'flex',
            gap: 'var(--space-3)',
            alignItems: 'center'
          }}>
            {user ? (
              <>
                {/* Theme Toggle */}
                <ThemeToggle />

                {/* Notifications */}
                <div style={{ position: 'relative' }} ref={dropdownRef}>
                  <button
                    onClick={() => {
                      setShowNotifications(!showNotifications);
                      setShowDropdown(false);
                    }}
                    style={{
                      position: 'relative',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: '40px',
                      height: '40px',
                      borderRadius: 'var(--radius-full)',
                      border: '1.5px solid var(--gray-300)',
                      background: 'var(--white)',
                      color: 'var(--text-primary)',
                      cursor: 'pointer',
                      transition: 'all var(--transition-fast)',
                      boxShadow: 'var(--shadow-sm)'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = 'var(--gray-100)';
                      e.currentTarget.style.transform = 'scale(1.05)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'var(--white)';
                      e.currentTarget.style.transform = 'scale(1)';
                    }}
                  >
                    <Bell size={18} />
                    {/* Notification Badge */}
                    <span style={{
                      position: 'absolute',
                      top: '6px',
                      right: '6px',
                      width: '8px',
                      height: '8px',
                      borderRadius: 'var(--radius-full)',
                      background: 'var(--severity-critical)',
                      border: '2px solid var(--white)'
                    }} />
                  </button>

                  {/* Notifications Dropdown */}
                  {showNotifications && (
                    <div style={{
                      position: 'absolute',
                      top: 'calc(100% + var(--space-2))',
                      right: 0,
                      width: '320px',
                      background: 'var(--white)',
                      borderRadius: 'var(--radius-xl)',
                      boxShadow: 'var(--shadow-xl)',
                      border: '1px solid var(--gray-200)',
                      padding: 'var(--space-2)',
                      zIndex: 'var(--z-dropdown)',
                      animation: 'slideDown var(--transition-base) ease-out'
                    }}>
                      <div style={{
                        padding: 'var(--space-4)',
                        borderBottom: '1px solid var(--gray-200)',
                        fontWeight: 'var(--font-weight-semibold)',
                        fontSize: 'var(--font-size-lg)'
                      }}>
                        Notifications
                      </div>
                      <div style={{
                        maxHeight: '400px',
                        overflowY: 'auto',
                        padding: 'var(--space-2)'
                      }}>
                        <div style={{
                          padding: 'var(--space-4)',
                          textAlign: 'center',
                          color: 'var(--text-tertiary)',
                          fontSize: 'var(--font-size-sm)'
                        }}>
                          No new notifications
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* User Avatar & Dropdown */}
                <div style={{ position: 'relative' }} ref={dropdownRef}>
                  <button
                    onClick={() => {
                      setShowDropdown(!showDropdown);
                      setShowNotifications(false);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 'var(--space-2)',
                      padding: 'var(--space-2)',
                      borderRadius: 'var(--radius-lg)',
                      border: '1.5px solid var(--gray-300)',
                      background: 'var(--white)',
                      cursor: 'pointer',
                      transition: 'all var(--transition-fast)',
                      boxShadow: 'var(--shadow-sm)'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = 'var(--gray-100)';
                      e.currentTarget.style.boxShadow = 'var(--shadow-md)';
                    }}
                    onMouseLeave={(e) => {
                      if (!showDropdown) {
                        e.currentTarget.style.background = 'var(--white)';
                        e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
                      }
                    }}
                  >
                    <div style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: 'var(--radius-full)',
                      background: 'linear-gradient(135deg, var(--primary-blue), var(--accent-blue))',
                      color: 'white',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontWeight: 'var(--font-weight-semibold)',
                      fontSize: 'var(--font-size-sm)',
                      boxShadow: 'var(--shadow-sm)'
                    }}>
                      {(user.full_name || user.username)?.[0]?.toUpperCase() || 'U'}
                    </div>
                    <span style={{
                      fontWeight: 'var(--font-weight-medium)',
                      color: 'var(--text-primary)',
                      fontSize: 'var(--font-size-base)',
                      display: 'none'
                    }} className="desktop-only">
                      {user.full_name || user.username}
                    </span>
                    <ChevronDown
                      size={16}
                      style={{
                        color: 'var(--text-secondary)',
                        transition: 'transform var(--transition-fast)',
                        transform: showDropdown ? 'rotate(180deg)' : 'rotate(0deg)'
                      }}
                    />
                  </button>

                  {/* Dropdown Menu */}
                  {showDropdown && (
                    <div style={{
                      position: 'absolute',
                      top: 'calc(100% + var(--space-2))',
                      right: 0,
                      width: '240px',
                      background: 'var(--white)',
                      borderRadius: 'var(--radius-xl)',
                      boxShadow: 'var(--shadow-xl)',
                      border: '1px solid var(--gray-200)',
                      padding: 'var(--space-2)',
                      zIndex: 'var(--z-dropdown)',
                      animation: 'slideDown var(--transition-base) ease-out'
                    }}>
                      <div style={{
                        padding: 'var(--space-3) var(--space-4)',
                        borderBottom: '1px solid var(--gray-200)',
                        marginBottom: 'var(--space-2)'
                      }}>
                        <div style={{
                          fontWeight: 'var(--font-weight-semibold)',
                          fontSize: 'var(--font-size-base)',
                          color: 'var(--text-primary)',
                          marginBottom: 'var(--space-1)'
                        }}>
                          {user.full_name || user.username}
                        </div>
                        <div style={{
                          fontSize: 'var(--font-size-sm)',
                          color: 'var(--text-tertiary)'
                        }}>
                          {user.email || 'user@civica.gov'}
                        </div>
                      </div>

                      <Link
                        to="/profile"
                        onClick={() => setShowDropdown(false)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 'var(--space-3)',
                          padding: 'var(--space-3) var(--space-4)',
                          borderRadius: 'var(--radius-md)',
                          color: 'var(--text-primary)',
                          textDecoration: 'none',
                          fontSize: 'var(--font-size-base)',
                          transition: 'all var(--transition-fast)',
                          marginBottom: 'var(--space-1)'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = 'var(--gray-100)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'transparent';
                        }}
                      >
                        <UserIcon size={18} />
                        Profile
                      </Link>

                      <Link
                        to="/settings"
                        onClick={() => setShowDropdown(false)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 'var(--space-3)',
                          padding: 'var(--space-3) var(--space-4)',
                          borderRadius: 'var(--radius-md)',
                          color: 'var(--text-primary)',
                          textDecoration: 'none',
                          fontSize: 'var(--font-size-base)',
                          transition: 'all var(--transition-fast)',
                          marginBottom: 'var(--space-1)'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = 'var(--gray-100)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'transparent';
                        }}
                      >
                        <Settings size={18} />
                        Settings
                      </Link>

                      <div style={{
                        height: '1px',
                        background: 'var(--gray-200)',
                        margin: 'var(--space-2) 0'
                      }} />

                      <button
                        onClick={handleLogout}
                        style={{
                          width: '100%',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 'var(--space-3)',
                          padding: 'var(--space-3) var(--space-4)',
                          borderRadius: 'var(--radius-md)',
                          border: 'none',
                          background: 'transparent',
                          color: 'var(--severity-critical)',
                          cursor: 'pointer',
                          fontSize: 'var(--font-size-base)',
                          fontWeight: 'var(--font-weight-medium)',
                          transition: 'all var(--transition-fast)',
                          textAlign: 'left'
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = '#fee2e2';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'transparent';
                        }}
                      >
                        <LogOut size={18} />
                        Logout
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <ThemeToggle />
                <Link to="/login" className="btn btn-outline" style={{ padding: 'var(--space-3) var(--space-5)' }}>
                  Login
                </Link>
                <Link to="/signup" className="btn btn-primary" style={{ padding: 'var(--space-3) var(--space-5)' }}>
                  Sign Up
                </Link>
              </>
            )}
          </div>
        </nav>
      </div>

      <style>{`
        @media (min-width: 768px) {
          .desktop-only {
            display: block !important;
          }
        }
        @media (max-width: 767px) {
          .desktop-only {
            display: none !important;
          }
        }
      `}</style>
    </header>
  );
};

export default Navbar;
