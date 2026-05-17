import React, { useState, useEffect } from 'react';
import MapsView from '../components/MapsView';
import { MapPin, Loader } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiClient, API_ENDPOINTS } from '../services/api';

const Maps = () => {
    const [issues, setIssues] = useState([]);
    const [userLocation, setUserLocation] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        // Get user location
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    setUserLocation({
                        lat: position.coords.latitude,
                        lng: position.coords.longitude
                    });
                },
                (err) => {
                    console.warn('Geolocation error:', err);
                    // Use default location (Kerala)
                    setUserLocation({ lat: 10.8505, lng: 76.2711 });
                }
            );
        } else {
            setUserLocation({ lat: 10.8505, lng: 76.2711 });
        }

        // Fetch issues
        fetchIssues();
    }, []);

    const { user } = useAuth();

    const fetchIssues = async () => {
        try {
            setLoading(true);
            
            if (user && user.role === 'authority') {
                // Fetch authority-specific dashboard issues
                const response = await apiClient.get(API_ENDPOINTS.AUTHORITY_DASHBOARD);
                
                // Normalizing to format expected by MapsView
                const issuesList = response.data
                    .filter(issue => issue.latitude && issue.longitude) // Only those with coordinates
                    .map(issue => ({
                        id: issue.id,
                        issue_type: issue.issue_type,
                        description: issue.description || '',
                        latitude: issue.latitude,
                        longitude: issue.longitude,
                        urgency_level: issue.urgency_level || 'Medium',
                        address: issue.address || 'Location Unknown',
                        created_at: issue.created_at || new Date().toISOString(),
                        status: issue.status || 'Pending'
                    }));
                setIssues(issuesList);
            } else {
                // Fetch all public clustered issues
                const response = await fetch('/api/maps/issues?cluster=false');
                const data = await response.json();

                if (data.success && data.markers) {
                    const issuesList = data.markers
                        .filter(m => m.type !== 'cluster')
                        .map(marker => ({
                            id: marker.id,
                            issue_type: marker.type,
                            description: marker.description || '',
                            latitude: marker.lat,
                            longitude: marker.lng,
                            urgency_level: marker.severity || 'Medium',
                            address: marker.description || '',
                            created_at: marker.created_at || new Date().toISOString(),
                            status: marker.status || 'Pending'
                        }));
                    setIssues(issuesList);
                }
            }
        } catch (err) {
            console.error('Failed to fetch issues:', err);
            setError('Failed to load map data');
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                height: '100vh',
                flexDirection: 'column',
                gap: '20px'
            }}>
                <Loader size={32} className="spin" />
                <p style={{ fontSize: '16px', color: 'var(--text-light)' }}>Loading map...</p>
            </div>
        );
    }

    return (
        <div style={{ padding: '20px', height: 'calc(100vh - 80px)' }}>
            <div style={{ marginBottom: '20px' }}>
                <h1 style={{ fontSize: '28px', fontWeight: 600, marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <MapPin color="var(--primary-blue)" />
                    Issue Map
                </h1>
                <p style={{ fontSize: '14px', color: 'var(--text-light)' }}>
                    View all reported civic issues on the map. Click markers for details.
                </p>
            </div>

            {error && (
                <div style={{
                    background: '#fff5f5',
                    border: '1px solid #ffc9c9',
                    borderRadius: '8px',
                    padding: '12px',
                    marginBottom: '20px',
                    color: '#862e2e'
                }}>
                    {error}
                </div>
            )}

            <div style={{ height: 'calc(100% - 100px)', borderRadius: '12px', overflow: 'hidden' }}>
                <MapsView
                    issues={issues}
                    userLocation={userLocation}
                    onIssueSelect={(issue) => {
                        console.log('Selected issue:', issue);
                    }}
                />
            </div>
        </div>
    );
};

export default Maps;

