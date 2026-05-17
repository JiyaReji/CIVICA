"""
Location Validation Utilities
Validates GPS coordinates and location data for accuracy and sanity
"""

def validate_coordinates(latitude, longitude):
    """
    Validate that coordinates are within valid ranges
    
    Args:
        latitude: Latitude value (-90 to 90)
        longitude: Longitude value (-180 to 180)
    
    Returns:
        bool: True if coordinates are valid, False otherwise
    """
    if latitude is None or longitude is None:
        return False
    
    try:
        lat = float(latitude)
        lon = float(longitude)
        
        # Check ranges
        if lat < -90 or lat > 90:
            print(f"[Validator] Invalid latitude: {lat} (must be -90 to 90)")
            return False
        
        if lon < -180 or lon > 180:
            print(f"[Validator] Invalid longitude: {lon} (must be -180 to 180)")
            return False
        
        # Check for null island (0, 0) - often indicates missing/default GPS
        if lat == 0.0 and lon == 0.0:
            print(f"[Validator] Suspicious coordinates: (0, 0) - likely missing GPS data")
            return False
        
        return True
        
    except (ValueError, TypeError) as e:
        print(f"[Validator] Error validating coordinates: {e}")
        return False


def is_coordinate_reasonable(latitude, longitude, expected_region=None):
    """
    Additional sanity checks for coordinates
    
    Args:
        latitude: Latitude value
        longitude: Longitude value
        expected_region: Optional dict with expected bounds
            e.g., {'lat_min': 8, 'lat_max': 37, 'lon_min': 68, 'lon_max': 97} for India
    
    Returns:
        bool: True if coordinates seem reasonable
    """
    if not validate_coordinates(latitude, longitude):
        return False
    
    # If expected region is provided, check if coordinates fall within it
    if expected_region:
        lat = float(latitude)
        lon = float(longitude)
        
        if 'lat_min' in expected_region and lat < expected_region['lat_min']:
            print(f"[Validator] Latitude {lat} below expected minimum {expected_region['lat_min']}")
            return False
        
        if 'lat_max' in expected_region and lat > expected_region['lat_max']:
            print(f"[Validator] Latitude {lat} above expected maximum {expected_region['lat_max']}")
            return False
        
        if 'lon_min' in expected_region and lon < expected_region['lon_min']:
            print(f"[Validator] Longitude {lon} below expected minimum {expected_region['lon_min']}")
            return False
        
        if 'lon_max' in expected_region and lon > expected_region['lon_max']:
            print(f"[Validator] Longitude {lon} above expected maximum {expected_region['lon_max']}")
            return False
    
    return True


def validate_location_data(location_dict):
    """
    Validate a complete location data dictionary
    
    Args:
        location_dict: Dictionary with 'latitude' and 'longitude' keys
    
    Returns:
        dict: Validation result with 'valid' bool and 'errors' list
    """
    result = {
        'valid': False,
        'errors': []
    }
    
    if not location_dict:
        result['errors'].append("Location data is None or empty")
        return result
    
    if 'latitude' not in location_dict:
        result['errors'].append("Missing 'latitude' field")
    
    if 'longitude' not in location_dict:
        result['errors'].append("Missing 'longitude' field")
    
    if result['errors']:
        return result
    
    # Validate coordinates
    if not validate_coordinates(location_dict['latitude'], location_dict['longitude']):
        result['errors'].append("Invalid coordinate values")
        return result
    
    result['valid'] = True
    return result


# India-specific bounds for CIVICA platform
INDIA_BOUNDS = {
    'lat_min': 6.0,   # Southern tip
    'lat_max': 37.0,  # Northern border
    'lon_min': 68.0,  # Western border
    'lon_max': 98.0   # Eastern border
}


def validate_india_coordinates(latitude, longitude):
    """
    Validate coordinates are within India's approximate bounds
    Useful for CIVICA platform to catch obviously wrong GPS data
    
    Args:
        latitude: Latitude value
        longitude: Longitude value
    
    Returns:
        bool: True if coordinates are within India
    """
    return is_coordinate_reasonable(latitude, longitude, INDIA_BOUNDS)
