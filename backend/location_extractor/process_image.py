import sys
from pathlib import Path

# Add location_extractor to path if not already there
_current_dir = Path(__file__).parent
if str(_current_dir) not in sys.path:
    sys.path.insert(0, str(_current_dir))

from extract_location import extract_location
from reverse_geocode import convert_to_address


def auto_extract_location(image_path):
    """
    Process the image without manual intervention:
    1. Try extracting GPS from EXIF
    2. Convert GPS to place name
    3. Return result if successful, else return status indicating failure
    """
    # Step 1: Extract GPS
    location = extract_location(image_path)

    if location:
        print("[AutoExtract] GPS metadata found.")
        print("[AutoExtract] Converting coordinates to place name...")

        # Step 2: Reverse Geocode
        address = convert_to_address(
            location["latitude"],
            location["longitude"]
        )

        if address:
            return {
                "status": "success",
                "message": "Location extracted and converted successfully",
                "data": {
                    "full_address": address,
                    "latitude": location["latitude"],
                    "longitude": location["longitude"]
                }
            }
        else:
            return {
                "status": "success",
                "message": "Could not fetch address from coordinates.",
                "data": {
                    "latitude": location["latitude"],
                    "longitude": location["longitude"]
                }
            }

    return {
        "status": "not_found",
        "message": "No GPS metadata found in this image.",
        "data": None
    }


def process_image(image_path):
    """
    Process the image:
    1. Try extracting GPS from EXIF
    2. Convert GPS to place name
    3. If anything fails → ask manual input
    """
    result = auto_extract_location(image_path)

    if result["status"] == "success":
        # Adjust for legacy return format if necessary, 
        # but here we return the address string directly for compatibility
        return {
            "status": "success",
            "message": result["message"],
            "data": result["data"]["full_address"]
        }

    # -------------------------------
    # MANUAL FALLBACK
    # -------------------------------
    if result["status"] == "failed":
        print("\n[AutoExtract] Could not fetch address from coordinates.")
    else:
        print("\n[AutoExtract] No GPS metadata found in this image.")
        
    print("Please enter the location manually:")

    place_name = input("Enter Place Name: ").strip()
    city_name = input("Enter City Name: ").strip()
    district_name = input("Enter District/State Name: ").strip()

    if place_name and city_name and district_name:
        return {
            "status": "manual",
            "message": "Location entered manually",
            "data": {
                "place": place_name,
                "city": city_name,
                "district": district_name
            }
        }

    return {
        "status": "failed",
        "message": "Incomplete location information provided",
        "data": None
    }

