"""
Google Maps Integration Service
Provides geolocation data, map visualization, and route safety checks
"""
import logging
from typing import Dict, List, Optional, Tuple
from dataclasses import dataclass
import math
import googlemaps
from datetime import datetime
import requests

logger = logging.getLogger(__name__)


@dataclass
class IssueMarker:
    """Represents an issue marker on the map"""
    id: int
    latitude: float
    longitude: float
    issue_type: str
    severity: str
    description: str
    status: str
    created_at: str
    
    def to_dict(self) -> Dict:
        """Convert to dictionary for JSON serialization"""
        return {
            "id": self.id,
            "lat": self.latitude,
            "lng": self.longitude,
            "type": self.issue_type,
            "severity": self.severity,
            "description": self.description,
            "status": self.status,
            "created_at": self.created_at,
            "color": self._get_color()
        }
    
    def _get_color(self) -> str:
        """Get marker color (All markers are red as per user request)"""
        return "#DC2626"


class MapsService:
    """Handle Google Maps integration and geolocation features"""
    
    def __init__(self, api_key: Optional[str] = None):
        """
        Initialize maps service
        
        Args:
            api_key: Google Maps API key (required for full functionality)
        """
        self.api_key = api_key
        self.enabled = api_key is not None
        
        if self.enabled:
            try:
                self.client = googlemaps.Client(key=api_key)
                logger.info("Google Maps client initialized successfully")
            except Exception as e:
                logger.error(f"Failed to initialize Google Maps client: {e}")
                self.client = None
                self.enabled = False
        else:
            self.client = None
            logger.warning("Google Maps API key not provided, some features disabled")
    
    def geocode(self, address: str) -> Optional[Dict]:
        """
        Geocode an address to coordinates (tries Google, then Nominatim)
        """
        if not address or address.lower() == "unknown location":
            return None

        # 1. Try Google if enabled
        if self.enabled and self.client:
            try:
                geocode_result = self.client.geocode(address)
                if geocode_result:
                    location = geocode_result[0]['geometry']['location']
                    return {
                        "latitude": location['lat'],
                        "longitude": location['lng'],
                        "formatted_address": geocode_result[0]['formatted_address'],
                        "place_id": geocode_result[0].get('place_id')
                    }
            except Exception as e:
                logger.error(f"Google Geocoding failed: {e}")

        # 2. Try Nominatim (OSM) as fallback
        try:
            # Append Kerala, India for better precision if not likely a full address
            query = address
            if "," not in address:
                query = f"{address}, Kerala, India"
                
            logger.info(f"Attempting Nominatim geocoding for: {query}")
            headers = {'User-Agent': 'Civica-CityView-App/1.0 (contact: info@civica.org)'}
            url = f"https://nominatim.openstreetmap.org/search?format=json&q={requests.utils.quote(query)}&limit=1"
            response = requests.get(url, headers=headers, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                if data:
                    logger.info(f"Nominatim success: {data[0]['lat']}, {data[0]['lon']}")
                    return {
                        "latitude": float(data[0]['lat']),
                        "longitude": float(data[0]['lon']),
                        "formatted_address": data[0].get('display_name'),
                        "place_id": data[0].get('place_id')
                    }
                else:
                    logger.warning(f"Nominatim returned no results for: {query}")
            else:
                logger.error(f"Nominatim API error: {response.status_code} - {response.text}")
        except Exception as e:
            logger.error(f"Nominatim Geocoding failed: {e}")
        
        return None
    
    def reverse_geocode(self, lat: float, lng: float) -> Optional[Dict]:
        """
        Reverse geocode coordinates to address
        
        Args:
            lat: Latitude
            lng: Longitude
            
        Returns:
            Dict with formatted_address, components, or None
        """
        if not self.enabled or not self.client:
            return None
        
        try:
            reverse_result = self.client.reverse_geocode((lat, lng))
            if reverse_result:
                return {
                    "formatted_address": reverse_result[0]['formatted_address'],
                    "components": reverse_result[0].get('address_components', []),
                    "place_id": reverse_result[0].get('place_id')
                }
        except Exception as e:
            logger.error(f"Reverse geocoding failed: {e}")
        
        return None
    
    def get_issues_for_map(self, issues: List) -> List[Dict]:
        """
        Convert database issues to map markers
        
        Args:
            issues: List of Issue model instances
            
        Returns:
            List of marker dictionaries
        """
        markers = []
        
        for issue in issues:
            # Skip issues without location
            if not issue.latitude or not issue.longitude:
                continue
            
            marker = IssueMarker(
                id=issue.id,
                latitude=issue.latitude,
                longitude=issue.longitude,
                issue_type=issue.issue_type or "Unknown",
                severity=issue.urgency_level or "Medium",
                description=issue.description[:100] + "..." if len(issue.description) > 100 else issue.description,
                status=issue.status,
                created_at=issue.created_at.isoformat() if issue.created_at else ""
            )
            
            markers.append(marker.to_dict())
        
        return markers
    
    def cluster_markers(
        self,
        markers: List[Dict],
        zoom_level: int = 12,
        grid_size: int = 60
    ) -> List[Dict]:
        """
        Cluster nearby markers for performance
        
        Args:
            markers: List of marker dictionaries
            zoom_level: Current map zoom level
            grid_size: Clustering grid size in pixels
            
        Returns:
            List of clustered markers
        """
        if zoom_level >= 15:  # Don't cluster at high zoom
            return markers
        
        # Simple grid-based clustering
        clusters = {}
        
        for marker in markers:
            # Calculate grid cell
            lat_grid = int(marker["lat"] * 100 / grid_size)
            lng_grid = int(marker["lng"] * 100 / grid_size)
            grid_key = (lat_grid, lng_grid)
            
            if grid_key not in clusters:
                clusters[grid_key] = {
                    "lat": marker["lat"],
                    "lng": marker["lng"],
                    "count": 0,
                    "issues": [],
                    "severity": marker["severity"]
                }
            
            clusters[grid_key]["count"] += 1
            clusters[grid_key]["issues"].append(marker)
            
            # Update severity to highest in cluster
            if self._severity_level(marker["severity"]) > self._severity_level(clusters[grid_key]["severity"]):
                clusters[grid_key]["severity"] = marker["severity"]
        
        # Convert clusters to markers
        result = []
        for cluster in clusters.values():
            if cluster["count"] == 1:
                # Single marker, return as-is
                result.append(cluster["issues"][0])
            else:
                # Multiple markers, create cluster
                result.append({
                    "lat": cluster["lat"],
                    "lng": cluster["lng"],
                    "type": "cluster",
                    "count": cluster["count"],
                    "severity": cluster["severity"],
                    "color": self._get_severity_color(cluster["severity"]),
                    "issues": cluster["issues"]
                })
        
        return result
    
    def _severity_level(self, severity: str) -> int:
        """Convert severity to numeric level"""
        levels = {"Low": 1, "Medium": 2, "High": 3, "Critical": 4}
        return levels.get(severity, 0)
    
    def _get_severity_color(self, severity: str) -> str:
        """Get color for severity (All markers are red)"""
        return "#DC2626"
    
    def calculate_distance(
        self,
        lat1: float,
        lon1: float,
        lat2: float,
        lon2: float
    ) -> float:
        """
        Calculate distance between two points using Haversine formula
        
        Returns:
            Distance in kilometers
        """
        R = 6371  # Earth's radius in km
        
        lat1_rad = math.radians(lat1)
        lat2_rad = math.radians(lat2)
        delta_lat = math.radians(lat2 - lat1)
        delta_lon = math.radians(lon2 - lon1)
        
        a = (math.sin(delta_lat / 2) ** 2 +
             math.cos(lat1_rad) * math.cos(lat2_rad) *
             math.sin(delta_lon / 2) ** 2)
        c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
        
        distance = R * c
        return distance
    
    def get_nearby_issues(
        self,
        user_lat: float,
        user_lon: float,
        issues: List,
        radius_km: float = 5.0
    ) -> List[Dict]:
        """
        Get issues within radius of user location
        
        Args:
            user_lat: User latitude
            user_lon: User longitude
            issues: List of Issue model instances
            radius_km: Search radius in kilometers
            
        Returns:
            List of nearby issues with distance
        """
        nearby = []
        
        for issue in issues:
            if not issue.latitude or not issue.longitude:
                continue
            
            distance = self.calculate_distance(
                user_lat, user_lon,
                issue.latitude, issue.longitude
            )
            
            if distance <= radius_km:
                nearby.append({
                    "id": issue.id,
                    "type": issue.issue_type,
                    "severity": issue.urgency_level or "Medium",
                    "description": issue.description,
                    "distance_km": round(distance, 2),
                    "latitude": issue.latitude,
                    "longitude": issue.longitude,
                    "status": issue.status
                })
        
        # Sort by distance
        nearby.sort(key=lambda x: x["distance_km"])
        
        return nearby
    
    def get_directions(
        self,
        origin: Tuple[float, float],
        destination: Tuple[float, float],
        mode: str = "driving"
    ) -> Optional[Dict]:
        """
        Get directions between two points using Google Maps Directions API
        
        Args:
            origin: (lat, lng) tuple
            destination: (lat, lng) tuple
            mode: travel mode (driving, walking, bicycling, transit)
            
        Returns:
            Dict with route information, or None
        """
        if not self.enabled or not self.client:
            return None
        
        try:
            directions_result = self.client.directions(
                origin=origin,
                destination=destination,
                mode=mode,
                departure_time=datetime.now()
            )
            
            if directions_result:
                route = directions_result[0]
                leg = route['legs'][0]
                
                # Extract route points
                route_points = []
                for step in leg['steps']:
                    start = step['start_location']
                    route_points.append((start['lat'], start['lng']))
                    end = step['end_location']
                    route_points.append((end['lat'], end['lng']))
                
                return {
                    "distance_meters": leg['distance']['value'],
                    "distance_text": leg['distance']['text'],
                    "duration_seconds": leg['duration']['value'],
                    "duration_text": leg['duration']['text'],
                    "route_points": route_points,
                    "polyline": route['overview_polyline']['points'],
                    "summary": route.get('summary', '')
                }
        except Exception as e:
            logger.error(f"Directions API failed: {e}")
        
        return None
    
    def check_route_safety(
        self,
        route_points: List[Tuple[float, float]],
        issues: List,
        buffer_km: float = 0.5
    ) -> Dict:
        """
        Check if a route passes through any issue locations
        
        Args:
            route_points: List of (lat, lon) tuples defining the route
            issues: List of Issue model instances
            buffer_km: Buffer distance around route in km
            
        Returns:
            Dict with safety information including route blocking warnings
        """
        warnings = []
        blocked_roads = []
        
        for issue in issues:
            if not issue.latitude or not issue.longitude:
                continue
            
            # Check if issue is near any route point
            min_distance = float('inf')
            for route_lat, route_lon in route_points:
                distance = self.calculate_distance(
                    route_lat, route_lon,
                    issue.latitude, issue.longitude
                )
                min_distance = min(min_distance, distance)
            
            if min_distance <= buffer_km:
                warning = {
                    "issue_id": issue.id,
                    "type": issue.issue_type,
                    "severity": issue.urgency_level or "Medium",
                    "distance_km": round(min_distance, 2),
                    "description": issue.description,
                    "latitude": issue.latitude,
                    "longitude": issue.longitude
                }
                
                # Check if it blocks the road
                blocking_types = ["Pothole", "Road Damage", "Fallen Tree", "Flood", "Road Crack"]
                if issue.issue_type in blocking_types and issue.urgency_level in ["High", "Critical"]:
                    blocked_roads.append(warning)
                else:
                    warnings.append(warning)
        
        is_safe = len(blocked_roads) == 0
        
        return {
            "is_safe": is_safe,
            "warnings": warnings,
            "blocked_roads": blocked_roads,
            "total_issues": len(warnings) + len(blocked_roads),
            "route_blocked": len(blocked_roads) > 0
        }


# Singleton instance
_maps_service = None

def get_maps_service(api_key: Optional[str] = None) -> MapsService:
    """Get or create maps service instance"""
    global _maps_service
    if _maps_service is None:
        _maps_service = MapsService(api_key)
    return _maps_service


if __name__ == "__main__":
    # Test the service
    service = get_maps_service()
    print("Maps service initialized")
    print(f"Enabled: {service.enabled}")
