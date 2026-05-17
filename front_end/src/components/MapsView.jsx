import React, { useState, useEffect, useRef } from 'react';
import { MapPin, AlertTriangle, Navigation, X, Globe, Layers } from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup, Tooltip, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default marker icon in Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Custom 📍 Marker Icon
const pinIcon = L.divIcon({
    html: '<span style="font-size: 24px;">📍</span>',
    className: 'custom-pin-icon',
    iconSize: [30, 30],
    iconAnchor: [15, 30],
    popupAnchor: [0, -30]
});

// Inject marker CSS
if (typeof document !== 'undefined') {
    const style = document.createElement('style');
    style.innerHTML = `
        .custom-pin-icon {
            background: none !important;
            border: none !important;
        }
    `;
    document.head.appendChild(style);
}

// Component to handle map centering and bounds
const MapController = ({ items, userLocation }) => {
    const map = useMap();

    useEffect(() => {
        if (items.length > 0) {
            const bounds = L.latLngBounds(items.map(item => [item.latitude, item.longitude]));
            map.fitBounds(bounds, { padding: [50, 50] });
        } else if (userLocation) {
            map.setView([userLocation.lat, userLocation.lng], 13);
        }
    }, [items, userLocation, map]);

    return null;
};

const MapsView = ({ issues: initialIssues = [], userLocation = null, onIssueSelect = null }) => {
    const [issues, setIssues] = useState(initialIssues);
    const [selectedIssue, setSelectedIssue] = useState(null);
    const [nearbyIssues, setNearbyIssues] = useState([]);
    const [routeSafety, setRouteSafety] = useState(null);
    const [useGoogleMaps, setUseGoogleMaps] = useState(false);
    const googleMapRef = useRef(null);

    const defaultCenter = userLocation || { lat: 10.8505, lng: 76.2711 }; // Kerala default

    useEffect(() => {
        setIssues(initialIssues);
    }, [initialIssues]);

    useEffect(() => {
        if (userLocation) {
            fetchNearbyIssues();
        }
    }, [userLocation]);

    useEffect(() => {
        if (useGoogleMaps && window.google) {
            initializeGoogleMap();
        }
    }, [useGoogleMaps, issues]);

    const initializeGoogleMap = () => {
        if (!googleMapRef.current || !window.google) return;

        const mapInstance = new window.google.maps.Map(googleMapRef.current, {
            zoom: 12,
            center: defaultCenter,
            mapTypeControl: true,
            fullscreenControl: true
        });

        issues.forEach(issue => {
            if (!issue.latitude || !issue.longitude) return;

            const marker = new window.google.maps.Marker({
                position: { lat: issue.latitude, lng: issue.longitude },
                map: mapInstance,
                label: { text: '📍', fontSize: '24px' },
                icon: { path: window.google.maps.SymbolPath.CIRCLE, scale: 0 },
                title: issue.issue_type
            });

            marker.addListener('click', () => {
                setSelectedIssue(issue);
                if (onIssueSelect) onIssueSelect(issue);
            });
        });
    };



    const fetchNearbyIssues = async () => {
        if (!userLocation) return;
        try {
            const response = await fetch(
                `/api/maps/nearby?latitude=${userLocation.lat}&longitude=${userLocation.lng}&radius_km=5`
            );
            const data = await response.json();
            if (data.success) {
                setNearbyIssues(data.issues || []);
            }
        } catch (err) {
            console.error('Failed to fetch nearby issues:', err);
        }
    };

    const getSeverityColor = (severity) => {
        const colors = {
            'Critical': '#DC2626',
            'High': '#DC2626',
            'Medium': '#F59E0B',
            'Low': '#EAB308'
        };
        return colors[severity] || '#6B7280';
    };

    return (
        <div style={{ position: 'relative', width: '100%', height: '600px', borderRadius: '15px', overflow: 'hidden', boxShadow: '0 10px 30px rgba(0,0,0,0.1)' }}>

            {/* Map Switching Toggle */}
            <div style={{
                position: 'absolute', top: '15px', left: '15px', zIndex: 1000,
                display: 'flex', gap: '10px'
            }}>
                <button
                    onClick={() => setUseGoogleMaps(!useGoogleMaps)}
                    style={{
                        padding: '10px 15px', borderRadius: '10px', background: 'white', border: 'none',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.15)', cursor: 'pointer',
                        display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600,
                        color: useGoogleMaps ? 'var(--primary-blue)' : '#666',
                        transition: 'all 0.3s ease'
                    }}
                >
                    {useGoogleMaps ? <Globe size={18} /> : <Layers size={18} />}
                    {useGoogleMaps ? 'Switch to OpenStreetMap' : 'Switch to Google Maps'}
                </button>
            </div>

            {/* Map Renderer */}
            {useGoogleMaps ? (
                <div ref={googleMapRef} style={{ width: '100%', height: '100%' }} />
            ) : (
                <MapContainer
                    center={[defaultCenter.lat, defaultCenter.lng]}
                    zoom={12}
                    style={{ height: '100%', width: '100%' }}
                >
                    <TileLayer
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                    <MapController items={issues.filter(i => i.latitude && i.longitude)} userLocation={userLocation} />

                    {issues.map(issue => (
                        issue.latitude && issue.longitude && (
                            <Marker
                                key={issue.id}
                                position={[issue.latitude, issue.longitude]}
                                icon={pinIcon}
                                eventHandlers={{
                                    click: () => {
                                        setSelectedIssue(issue);
                                        if (onIssueSelect) onIssueSelect(issue);
                                    }
                                }}
                            >
                                <Tooltip direction="top" offset={[0, -20]} opacity={1}>
                                    <div style={{ padding: '5px' }}>
                                        <h4 style={{ margin: '0 0 5px 0', color: getSeverityColor(issue.urgency_level) }}>{issue.issue_type}</h4>
                                        <p style={{ margin: 0, fontSize: '12px' }}>{issue.description.substring(0, 50)}...</p>
                                    </div>
                                </Tooltip>
                                <Popup>
                                    <div style={{ minWidth: '150px' }}>
                                        <strong style={{ display: 'block', marginBottom: '5px' }}>{issue.issue_type}</strong>
                                        <span style={{ fontSize: '12px', color: '#666' }}>{issue.address}</span>
                                    </div>
                                </Popup>
                            </Marker>
                        )
                    ))}

                    {userLocation && (
                        <Marker position={[userLocation.lat, userLocation.lng]}>
                            <Popup>Your Location</Popup>
                        </Marker>
                    )}
                </MapContainer>
            )}

            {/* Sidebar Summary Panel */}
            {selectedIssue && (
                <div style={{
                    position: 'absolute', top: '20px', right: '20px', width: '320px',
                    background: 'white', borderRadius: '12px', padding: '20px',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.15)', zIndex: 1000,
                    maxHeight: '80vh', overflowY: 'auto', animation: 'fadeIn 0.3s ease-out'
                }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                        <h3 style={{ margin: 0, fontSize: '18px', fontWeight: 600 }}>Issue Details</h3>
                        <button onClick={() => setSelectedIssue(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }}>
                            <X size={20} />
                        </button>
                    </div>

                    <div style={{ marginBottom: '15px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                            <MapPin size={16} color="var(--primary-blue)" />
                            <span style={{ fontSize: '14px', color: '#666' }}>{selectedIssue.address}</span>
                        </div>
                        <div style={{ marginBottom: '8px' }}>
                            <span style={{
                                background: getSeverityColor(selectedIssue.urgency_level),
                                color: 'white', padding: '4px 12px', borderRadius: '6px', fontSize: '12px', fontWeight: 600
                            }}>
                                {selectedIssue.urgency_level}
                            </span>
                        </div>
                        <p style={{ fontSize: '14px', color: '#333', lineHeight: '1.5', margin: '8px 0' }}>{selectedIssue.description}</p>
                    </div>
                </div>
            )}

            {/* Nearby Issues Summary */}
            {nearbyIssues.length > 0 && (
                <div style={{
                    position: 'absolute', bottom: '20px', left: '20px', background: 'white',
                    borderRadius: '12px', padding: '15px', boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                    zIndex: 1000, maxWidth: '300px'
                }}>
                    <h4 style={{ margin: '0 0 10px 0', fontSize: '14px', fontWeight: 600 }}>Nearby Issues</h4>
                    {nearbyIssues.slice(0, 3).map(issue => (
                        <div key={issue.id} style={{ marginBottom: '8px', fontSize: '12px' }}>
                            <span style={{ fontWeight: 600 }}>{issue.type}</span>
                            <span style={{ color: '#666', marginLeft: '8px' }}>{issue.distance_km}km away</span>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default MapsView;
