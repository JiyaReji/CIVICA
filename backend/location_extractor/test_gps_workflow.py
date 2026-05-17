"""
Comprehensive Test Suite for GPS Extraction Workflow
Tests GPS extraction, validation, and reverse geocoding
"""
import sys
from pathlib import Path

# Add current directory to path
sys.path.insert(0, str(Path(__file__).parent))

from extract_location import extract_location
from reverse_geocode import convert_to_address
from location_validator import validate_coordinates, validate_location_data, validate_india_coordinates


class TestResult:
    """Simple test result tracker"""
    def __init__(self):
        self.passed = 0
        self.failed = 0
        self.tests = []
    
    def add_pass(self, test_name, message=""):
        self.passed += 1
        self.tests.append({"name": test_name, "status": "PASS", "message": message})
        print(f"✅ PASS: {test_name}")
        if message:
            print(f"   {message}")
    
    def add_fail(self, test_name, message=""):
        self.failed += 1
        self.tests.append({"name": test_name, "status": "FAIL", "message": message})
        print(f"❌ FAIL: {test_name}")
        if message:
            print(f"   {message}")
    
    def summary(self):
        total = self.passed + self.failed
        print(f"\n{'='*60}")
        print(f"TEST SUMMARY")
        print(f"{'='*60}")
        print(f"Total Tests: {total}")
        print(f"Passed: {self.passed} ({self.passed/total*100:.1f}%)" if total > 0 else "Passed: 0")
        print(f"Failed: {self.failed} ({self.failed/total*100:.1f}%)" if total > 0 else "Failed: 0")
        print(f"{'='*60}")
        return self.failed == 0


def test_coordinate_validation(results):
    """Test coordinate validation functions"""
    print("\n--- Testing Coordinate Validation ---")
    
    # Test valid coordinates
    if validate_coordinates(10.034692, 76.549906):
        results.add_pass("Valid coordinates (Kerala)", "Lat: 10.034692, Lon: 76.549906")
    else:
        results.add_fail("Valid coordinates (Kerala)", "Should accept valid coordinates")
    
    # Test invalid latitude (out of range)
    if not validate_coordinates(95.0, 76.0):
        results.add_pass("Invalid latitude > 90", "Correctly rejected lat=95")
    else:
        results.add_fail("Invalid latitude > 90", "Should reject lat > 90")
    
    # Test invalid longitude (out of range)
    if not validate_coordinates(10.0, 200.0):
        results.add_pass("Invalid longitude > 180", "Correctly rejected lon=200")
    else:
        results.add_fail("Invalid longitude > 180", "Should reject lon > 180")
    
    # Test null island (0, 0)
    if not validate_coordinates(0.0, 0.0):
        results.add_pass("Null island detection", "Correctly rejected (0, 0)")
    else:
        results.add_fail("Null island detection", "Should reject (0, 0)")
    
    # Test None values
    if not validate_coordinates(None, 76.0):
        results.add_pass("None latitude", "Correctly rejected None latitude")
    else:
        results.add_fail("None latitude", "Should reject None values")


def test_india_bounds_validation(results):
    """Test India-specific coordinate validation"""
    print("\n--- Testing India Bounds Validation ---")
    
    # Test coordinates in India
    if validate_india_coordinates(10.034692, 76.549906):
        results.add_pass("India coordinates (Kerala)", "Correctly accepted Kerala coordinates")
    else:
        results.add_fail("India coordinates (Kerala)", "Should accept coordinates in India")
    
    # Test coordinates outside India (New York)
    if not validate_india_coordinates(40.7128, -74.0060):
        results.add_pass("Non-India coordinates (NYC)", "Correctly rejected NYC coordinates")
    else:
        results.add_fail("Non-India coordinates (NYC)", "Should reject coordinates outside India")


def test_location_data_validation(results):
    """Test complete location data validation"""
    print("\n--- Testing Location Data Validation ---")
    
    # Test valid location dict
    valid_loc = {"latitude": 10.034692, "longitude": 76.549906}
    result = validate_location_data(valid_loc)
    if result['valid']:
        results.add_pass("Valid location dict", "Accepted complete location data")
    else:
        results.add_fail("Valid location dict", f"Should accept valid data. Errors: {result['errors']}")
    
    # Test missing latitude
    missing_lat = {"longitude": 76.549906}
    result = validate_location_data(missing_lat)
    if not result['valid'] and 'latitude' in str(result['errors']):
        results.add_pass("Missing latitude detection", "Correctly detected missing latitude")
    else:
        results.add_fail("Missing latitude detection", "Should detect missing latitude")
    
    # Test None location
    result = validate_location_data(None)
    if not result['valid']:
        results.add_pass("None location data", "Correctly rejected None data")
    else:
        results.add_fail("None location data", "Should reject None data")


def test_gps_extraction_from_real_images(results):
    """Test GPS extraction from actual uploaded images"""
    print("\n--- Testing GPS Extraction from Real Images ---")
    
    # Find images with GPS data
    upload_dir = Path("../../backend/uploads")
    if not upload_dir.exists():
        upload_dir = Path("../uploads")
    
    if not upload_dir.exists():
        results.add_fail("Upload directory", "Could not find uploads directory")
        return
    
    # Test with known GPS image
    test_images = [
        "91e9e8da-2b0c-4056-beeb-3e786047b41b.jpg",
        "b72d2ab4-65ec-4adf-aa4e-40d94efa67af.jpg",
        "c5a9e675-94ca-4466-b486-b5e63655dd09.jpg"
    ]
    
    extracted_count = 0
    for img_name in test_images:
        img_path = upload_dir / img_name
        if img_path.exists():
            location = extract_location(str(img_path))
            if location:
                extracted_count += 1
                if validate_location_data(location)['valid']:
                    results.add_pass(f"GPS extraction: {img_name}", 
                                   f"Extracted valid GPS: ({location['latitude']:.6f}, {location['longitude']:.6f})")
                else:
                    results.add_fail(f"GPS extraction: {img_name}", 
                                   "Extracted GPS but validation failed")
    
    if extracted_count == 0:
        results.add_fail("GPS extraction from real images", "No GPS data extracted from any test image")


def test_reverse_geocoding(results):
    """Test reverse geocoding with known coordinates"""
    print("\n--- Testing Reverse Geocoding ---")
    
    # Test with Kerala coordinates
    try:
        address = convert_to_address(10.034692, 76.549906)
        if address and len(address) > 0:
            results.add_pass("Reverse geocoding (Kerala)", f"Got address: {address}")
        else:
            results.add_fail("Reverse geocoding (Kerala)", "No address returned")
    except Exception as e:
        results.add_fail("Reverse geocoding (Kerala)", f"Exception: {e}")
    
    # Test with invalid coordinates (should handle gracefully)
    try:
        address = convert_to_address(200.0, 300.0)
        if address is None:
            results.add_pass("Reverse geocoding (invalid coords)", "Correctly returned None for invalid coords")
        else:
            results.add_fail("Reverse geocoding (invalid coords)", "Should return None for invalid coords")
    except Exception as e:
        results.add_fail("Reverse geocoding (invalid coords)", f"Should handle gracefully, got exception: {e}")


def test_error_handling(results):
    """Test error handling for edge cases"""
    print("\n--- Testing Error Handling ---")
    
    # Test with non-existent file
    try:
        location = extract_location("nonexistent_file.jpg")
        if location is None:
            results.add_pass("Non-existent file handling", "Correctly returned None")
        else:
            results.add_fail("Non-existent file handling", "Should return None for missing file")
    except Exception as e:
        results.add_fail("Non-existent file handling", f"Should handle gracefully, got exception: {e}")
    
    # Test with non-image file
    try:
        # Create a temporary text file
        temp_file = Path("temp_test.txt")
        temp_file.write_text("This is not an image")
        
        location = extract_location(str(temp_file))
        if location is None:
            results.add_pass("Non-image file handling", "Correctly returned None for text file")
        else:
            results.add_fail("Non-image file handling", "Should return None for non-image file")
        
        # Cleanup
        temp_file.unlink()
    except Exception as e:
        results.add_fail("Non-image file handling", f"Exception: {e}")


def main():
    """Run all tests"""
    print("="*60)
    print("GPS EXTRACTION WORKFLOW TEST SUITE")
    print("="*60)
    
    results = TestResult()
    
    # Run all test suites
    test_coordinate_validation(results)
    test_india_bounds_validation(results)
    test_location_data_validation(results)
    test_gps_extraction_from_real_images(results)
    test_reverse_geocoding(results)
    test_error_handling(results)
    
    # Print summary
    all_passed = results.summary()
    
    return 0 if all_passed else 1


if __name__ == "__main__":
    exit(main())
