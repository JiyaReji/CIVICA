import React, { createContext, useState, useContext, useEffect } from 'react';
import { apiClient, API_ENDPOINTS } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Fetch full user profile
    const fetchUserProfile = async (token) => {
        try {
            const role = localStorage.getItem('role') || 'user';
            // Set basic user first so apiClient can use the token if needed
            // But apiClient might need the token in headers which it usually gets from localStorage
            const response = await apiClient.get('/api/auth/me');
            setUser(prev => ({
                ...prev,
                ...response.data,
                token: token || prev?.token,
                role: role
            }));
        } catch (err) {
            console.error('Failed to fetch user profile:', err);
            if (err.response?.status === 401) {
                logout();
            }
        }
    };

    // Load user from localStorage on mount
    useEffect(() => {
        const token = localStorage.getItem('token');
        const username = localStorage.getItem('username');
        const role = localStorage.getItem('role') || 'user';

        if (token && username) {
            setUser({ token, username, role });
            fetchUserProfile(token);
        }
        setLoading(false);
    }, []);

    /**
     * Login with email and password
     * @param {string} email
     * @param {string} password
     * @param {string} role - 'user' or 'authority'
     */
    const login = async (email, password, role = 'user') => {
        setLoading(true);
        setError(null);

        try {
            const endpoint = role === 'authority' ? API_ENDPOINTS.AUTHORITY_LOGIN : API_ENDPOINTS.LOGIN;
            const response = await apiClient.post(endpoint, {
                email,
                password
            });

            const { access_token, username } = response.data;

            // Store in localStorage
            localStorage.setItem('token', access_token);
            localStorage.setItem('username', username || email);
            localStorage.setItem('role', role);

            // Update state
            setUser({
                token: access_token,
                username: username || email,
                role: role,
                email: email
            });

            return response.data;
        } catch (err) {
            setError(err.message || 'Login failed');
            throw err;
        } finally {
            setLoading(false);
        }
    };

    /**
     * Signup with email and password
     */
    const signup = async (email, password, username, full_name) => {
        setLoading(true);
        setError(null);

        try {
            const response = await apiClient.post(API_ENDPOINTS.SIGNUP, {
                email,
                password,
                username,
                full_name
            });

            const { access_token, username: returnedUsername } = response.data;

            // Store in localStorage
            localStorage.setItem('token', access_token);
            localStorage.setItem('username', returnedUsername || username);
            localStorage.setItem('role', 'user');
            localStorage.setItem('user_id', '');

            // Update state
            setUser({
                token: access_token,
                username: returnedUsername || username,
                role: 'user',
                id: '',
                email: email
            });

            return response.data;
        } catch (err) {
            setError(err.message || 'Signup failed');
            throw err;
        } finally {
            setLoading(false);
        }
    };

    /**
     * Logout user
     */
    const logout = async () => {
        try {
            // Optional: Call logout endpoint to invalidate token on server
            await apiClient.post(API_ENDPOINTS.LOGOUT, {});
        } catch (err) {
            console.error('Logout API error:', err.message);
        }

        // Clear localStorage
        localStorage.removeItem('token');
        localStorage.removeItem('username');
        localStorage.removeItem('role');
        localStorage.removeItem('user_id');

        setUser(null);
        setError(null);
    };

    /**
     * Update user data (for profile updates)
     */
    const updateUser = (updates) => {
        setUser(prev => ({ ...prev, ...updates }));
    };

    /**
     * Clear error message
     */
    const clearError = () => {
        setError(null);
    };

    const value = {
        user,
        loading,
        error,
        login,
        signup,
        logout,
        updateUser,
        fetchUserProfile,
        clearError,
        isAuthenticated: !!user?.token
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};
