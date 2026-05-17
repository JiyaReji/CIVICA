import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { loginAPI, signupAPI, fetchCurrentUserAPI } from '../services/api';

interface User {
    id?: number;
    username: string;
    email: string;
    full_name?: string;
    phone_number?: string;
    city?: string;
    // id_proof fields kept optional for backward compatibility (no longer collected at signup)
    id_proof_type?: string;
    id_proof_number?: string;
    is_2fa_enabled?: boolean;
    privacy_anonymous?: boolean;
    privacy_show_name?: boolean;
    is_authority?: boolean;
    profile_image_url?: string;
}

interface AuthContextType {
    user: User | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    error: string | null;
    login: (email: string, password: string) => Promise<boolean>;
    signup: (data: any) => Promise<boolean>;
    logout: () => void;
    clearError: () => void;
    refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [isLoading, setIsLoading] = useState(true); // Start loading to check session
    const [error, setError] = useState<string | null>(null);

    const fetchProfile = async () => {
        try {
            const userData = await fetchCurrentUserAPI();
            setUser(userData);
        } catch (err) {
            console.error("Failed to fetch profile", err);
            // If token is invalid, logout
            logout();
        }
    };

    useEffect(() => {
        const token = localStorage.getItem('access_token');
        if (token) {
            fetchProfile().finally(() => setIsLoading(false));
        } else {
            setIsLoading(false);
        }
    }, []);

    const refreshProfile = async () => {
        await fetchProfile();
    }

    const login = async (email: string, password: string): Promise<boolean> => {
        setIsLoading(true);
        setError(null);
        try {
            const data = await loginAPI(email, password);
            localStorage.setItem('access_token', data.access_token);
            await fetchProfile(); // Fetch full details
            return true;
        } catch (err: any) {
            setError(err.message || 'Login failed');
            return false;
        } finally {
            setIsLoading(false);
        }
    };

    const signup = async (signupData: any): Promise<boolean> => {
        setIsLoading(true);
        setError(null);
        try {
            const data = await signupAPI(signupData);
            localStorage.setItem('access_token', data.access_token);
            await fetchProfile(); // Fetch full details
            return true;
        } catch (err: any) {
            setError(err.message || 'Signup failed');
            return false;
        } finally {
            setIsLoading(false);
        }
    };

    const logout = () => {
        localStorage.removeItem('access_token');
        localStorage.removeItem('username');
        setUser(null);
    };

    const clearError = () => setError(null);

    return (
        <AuthContext.Provider value={{
            user,
            isAuthenticated: !!user,
            isLoading,
            error,
            login,
            signup,
            logout,
            clearError,
            refreshProfile
        }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
