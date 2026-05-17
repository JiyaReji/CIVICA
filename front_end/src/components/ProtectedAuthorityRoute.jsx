import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedAuthorityRoute = ({ children }) => {
    const { user, loading } = useAuth();

    if (loading) {
        return <div style={{ display: 'flex', justifyContent: 'center', padding: '50px' }}>Loading...</div>;
    }

    if (!user) {
        return <Navigate to="/authority/login" replace />;
    }

    if (user.role !== 'authority') {
        // user is logged in but not authority
        return <Navigate to="/dashboard" replace />;
    }

    return children;
};

export default ProtectedAuthorityRoute;
