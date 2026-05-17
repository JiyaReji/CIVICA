import requests
import time
import json
from pathlib import Path

# Simple file-based cache for geocoding results
CACHE_FILE = Path(__file__).parent / ".geocode_cache.json"

def load_cache():
    """Load geocoding cache from file"""
    try:
        if CACHE_FILE.exists():
            with open(CACHE_FILE, 'r') as f:
                return json.load(f)
    except Exception as e:
        print(f"[ReverseGeocode] Error loading cache: {e}")
    return {}

def save_cache(cache):
    """Save geocoding cache to file"""
    try:
        with open(CACHE_FILE, 'w') as f:
            json.dump(cache, f, indent=2)
    except Exception as e:
        print(f"[ReverseGeocode] Error saving cache: {e}")

# Load cache on module import
_geocode_cache = load_cache()

def get_cache_key(latitude, longitude):
    """Generate cache key for coordinates (rounded to 6 decimal places)"""
    return f"{round(latitude, 6)},{round(longitude, 6)}"

def convert_to_address(latitude, longitude, max_retries=3):
    """
    Get detailed micro-location like:
    Thrikklathoor, Kavumpady
    
    Args:
        latitude: Latitude coordinate
        longitude: Longitude coordinate
        max_retries: Maximum number of retry attempts
    
    Returns:
        str: Address string or None if failed
    """
    # Check cache first
    cache_key = get_cache_key(latitude, longitude)
    if cache_key in _geocode_cache:
        print(f"[ReverseGeocode] Cache hit for {cache_key}")
        return _geocode_cache[cache_key]

    url = "https://nominatim.openstreetmap.org/reverse"
    params = {
        "lat": latitude,
        "lon": longitude,
        "format": "json",
        "addressdetails": 1
    }
    headers = {
        "User-Agent": "civica_location_app_v1"
    }

    for attempt in range(max_retries):
        try:
            # Respect Nominatim usage policy: max 1 request per second
            if attempt > 0:
                wait_time = 2 ** attempt  # Exponential backoff
                print(f"[ReverseGeocode] Retry {attempt + 1}/{max_retries}, waiting {wait_time}s...")
                time.sleep(wait_time)
            
            response = requests.get(url, params=params, headers=headers, timeout=10)

            if response.status_code == 200:
                data = response.json()
                address = data.get("address", {})

                # Priority order for building a descriptive location
                candidates = [
                    "amenity", "building", "house_number", "road", 
                    "neighbourhood", "suburb", "hamlet", "village", 
                    "town", "city_district", "city", 
                    "municipality", "county", "state"
                ]
                
                address_parts = []
                for key in candidates:
                    val = address.get(key)
                    if val and val not in address_parts:
                        address_parts.append(val)
                        if len(address_parts) >= 2: # Keep it concise
                            break
                
                if address_parts:
                    # If we don't have something specific, add at least the city/town
                    if len(address_parts) < 2:
                        city_part = address.get("city") or address.get("town") or address.get("municipality")
                        if city_part and city_part not in address_parts:
                            address_parts.append(city_part)
                    
                    result = ", ".join(address_parts)
                else:
                    # Absolute fallback: full display name
                    result = data.get("display_name")
                
                # Cache the result
                _geocode_cache[cache_key] = result
                save_cache(_geocode_cache)
                
                return result
            
            elif response.status_code == 429:
                # Rate limited
                print(f"[ReverseGeocode] Rate limited (429), attempt {attempt + 1}/{max_retries}")
                if attempt < max_retries - 1:
                    continue
            else:
                print(f"[ReverseGeocode] Status: {response.status_code}")
                if attempt < max_retries - 1:
                    continue
                return None

        except requests.exceptions.Timeout:
            print(f"[ReverseGeocode] Timeout on attempt {attempt + 1}/{max_retries}")
            if attempt < max_retries - 1:
                continue
        except requests.exceptions.RequestException as e:
            print(f"[ReverseGeocode] Request error on attempt {attempt + 1}/{max_retries}: {e}")
            if attempt < max_retries - 1:
                continue
        except Exception as e:
            print(f"[ReverseGeocode] Error: {str(e)}")
            return None
    
    print(f"[ReverseGeocode] All {max_retries} attempts failed")
    return None
