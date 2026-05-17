import exifread

def get_decimal_from_dms(dms, ref):
    try:
        def to_float(val):
            if hasattr(val, 'num') and hasattr(val, 'den'):
                return float(val.num) / float(val.den)
            try:
                # Handle cases like "12/1" string or actual numbers
                if isinstance(val, str) and '/' in val:
                    n, d = map(float, val.split('/'))
                    return n / d
                return float(val)
            except:
                return 0.0

        degrees = to_float(dms[0])
        minutes = to_float(dms[1])
        seconds = to_float(dms[2])

        decimal = degrees + (minutes / 60.0) + (seconds / 3600.0)

        if str(ref).upper() in ['S', 'W']:
            decimal = -decimal

        return decimal
    except Exception as e:
        print(f"[LocationExtractor] DMS conversion failed: {e}")
        return None


def validate_extracted_coordinates(lat, lon):
    """
    Validate extracted coordinates are within valid ranges
    Returns: (is_valid, error_message)
    """
    if lat is None or lon is None:
        return False, "Coordinates are None"
    
    try:
        lat_f = float(lat)
        lon_f = float(lon)
        
        if lat_f < -90 or lat_f > 90:
            return False, f"Latitude {lat_f} out of range (-90 to 90)"
        
        if lon_f < -180 or lon_f > 180:
            return False, f"Longitude {lon_f} out of range (-180 to 180)"
        
        if lat_f == 0.0 and lon_f == 0.0:
            return False, "Suspicious coordinates (0, 0) - likely missing GPS"
        
        return True, None
    except (ValueError, TypeError) as e:
        return False, f"Invalid coordinate format: {e}"


def extract_location_with_exifread(image_path):
    """Extract GPS using exifread library with enhanced parsing"""
    try:
        with open(image_path, 'rb') as img:
            # Try with details=True to get all tags
            tags = exifread.process_file(img, details=True, stop_tag=None)
            
            # 1. Try standard GPS tags (most common)
            lat_tag = tags.get('GPS GPSLatitude')
            lat_ref_tag = tags.get('GPS GPSLatitudeRef')
            lon_tag = tags.get('GPS GPSLongitude')
            lon_ref_tag = tags.get('GPS GPSLongitudeRef')

            # 2. Try alternative tag formats (some devices use different naming)
            if not lat_tag:
                # Try various alternative formats
                for alt_key in ['EXIF GPS GPSLatitude', 'Image GPS GPSLatitude', 
                               'GPS GPSInfo GPSLatitude', 'EXIF GPSInfo GPSLatitude']:
                    if alt_key in tags:
                        lat_tag = tags[alt_key]
                        break
            
            if not lat_ref_tag:
                for alt_key in ['EXIF GPS GPSLatitudeRef', 'Image GPS GPSLatitudeRef',
                               'GPS GPSInfo GPSLatitudeRef']:
                    if alt_key in tags:
                        lat_ref_tag = tags[alt_key]
                        break
            
            if not lon_tag:
                for alt_key in ['EXIF GPS GPSLongitude', 'Image GPS GPSLongitude',
                               'GPS GPSInfo GPSLongitude']:
                    if alt_key in tags:
                        lon_tag = tags[alt_key]
                        break
            
            if not lon_ref_tag:
                for alt_key in ['EXIF GPS GPSLongitudeRef', 'Image GPS GPSLongitudeRef',
                               'GPS GPSInfo GPSLongitudeRef']:
                    if alt_key in tags:
                        lon_ref_tag = tags[alt_key]
                        break
            
            # 3. Process if we have all required tags
            if lat_tag and lat_ref_tag and lon_tag and lon_ref_tag:
                lat = get_decimal_from_dms(lat_tag.values, lat_ref_tag.values)
                lon = get_decimal_from_dms(lon_tag.values, lon_ref_tag.values)
                
                if lat is not None and lon is not None:
                    # Validate coordinates
                    is_valid, error = validate_extracted_coordinates(lat, lon)
                    if is_valid:
                        print(f"[LocationExtractor] Successfully extracted: {lat:.6f}, {lon:.6f}")
                        return {
                            "latitude": lat,
                            "longitude": lon
                        }
                    else:
                        print(f"[LocationExtractor] Validation failed: {error}")
                        return None
            
            # 4. Last ditch effort: search all keys for GPS-related patterns
            print("[LocationExtractor] Standard tags missing, searching all tags...")
            all_gps_tags = {k: v for k, v in tags.items() if 'GPS' in k.upper() or 'LATITUDE' in k.upper() or 'LONGITUDE' in k.upper()}
            if all_gps_tags:
                print(f"[LocationExtractor] Found GPS-related tags: {list(all_gps_tags.keys())[:10]}...")
                # Try to extract from any GPSInfo structure
                for key, value in all_gps_tags.items():
                    if 'GPSInfo' in key and hasattr(value, 'values'):
                        # This might be a GPSInfo structure - try to parse
                        try:
                            if hasattr(value.values, '__iter__'):
                                # Could be structured GPS data
                                print(f"[LocationExtractor] Found GPSInfo structure in {key}")
                        except:
                            pass
                
    except FileNotFoundError:
        print(f"[LocationExtractor] File not found: {image_path}")
    except Exception as e:
        print(f"[LocationExtractor] Error reading EXIF with exifread: {e}")
        import traceback
        traceback.print_exc()

    return None


def extract_location_with_pil(image_path):
    """Fallback: Extract GPS using PIL/Pillow library"""
    try:
        from PIL import Image
        from PIL.ExifTags import TAGS, GPSTAGS
        
        image = Image.open(image_path)
        exif_data = image._getexif()
        
        if not exif_data:
            return None
        
        # Find GPS IFD
        gps_ifd = None
        for tag_id, value in exif_data.items():
            tag_name = TAGS.get(tag_id, tag_id)
            if tag_name == 'GPSInfo':
                gps_ifd = value
                break
        
        if not gps_ifd:
            return None
        
        # Parse GPS data
        gps_data = {}
        for tag_id, value in gps_ifd.items():
            tag_name = GPSTAGS.get(tag_id, tag_id)
            gps_data[tag_name] = value
        
        # Extract coordinates
        if 'GPSLatitude' in gps_data and 'GPSLongitude' in gps_data:
            lat = gps_data['GPSLatitude']
            lat_ref = gps_data.get('GPSLatitudeRef', 'N')
            lon = gps_data['GPSLongitude']
            lon_ref = gps_data.get('GPSLongitudeRef', 'E')
            
            # Convert to decimal
            lat_decimal = lat[0] + lat[1] / 60.0 + lat[2] / 3600.0
            if lat_ref == 'S':
                lat_decimal = -lat_decimal
            
            lon_decimal = lon[0] + lon[1] / 60.0 + lon[2] / 3600.0
            if lon_ref == 'W':
                lon_decimal = -lon_decimal
            
            # Validate
            is_valid, error = validate_extracted_coordinates(lat_decimal, lon_decimal)
            if is_valid:
                print(f"[LocationExtractor] PIL extracted: {lat_decimal}, {lon_decimal}")
                return {
                    "latitude": lat_decimal,
                    "longitude": lon_decimal
                }
            else:
                print(f"[LocationExtractor] PIL validation failed: {error}")
        
    except ImportError:
        print("[LocationExtractor] PIL/Pillow not available for fallback")
    except Exception as e:
        print(f"[LocationExtractor] Error reading EXIF with PIL: {e}")
    
    return None


def extract_location_from_video(video_path):
    """
    Extract GPS location from video file metadata
    Videos can have EXIF/GPS data in their metadata streams
    """
    print(f"[LocationExtractor] Attempting to extract location from video: {video_path}")
    
    # Try using ffprobe (ffmpeg) to extract metadata
    try:
        import subprocess
        import json
        
        # Use ffprobe to extract metadata
        cmd = [
            'ffprobe', '-v', 'quiet', '-print_format', 'json',
            '-show_format', '-show_streams', video_path
        ]
        
        result = subprocess.run(cmd, capture_output=True, text=True, timeout=10)
        if result.returncode == 0:
            metadata = json.loads(result.stdout)
            
            # Check format tags for GPS
            format_tags = metadata.get('format', {}).get('tags', {})
            
            # Common GPS tag names in video metadata
            gps_keys = ['location', 'GPS', 'gps', 'com.apple.quicktime.location',
                       'com.apple.quicktime.location.ISO6709', 'location.ISO6709']
            
            for key in gps_keys:
                if key in format_tags:
                    gps_str = format_tags[key]
                    # Parse ISO6709 format: +DDMMSS.SSS+DDDMMSS.SSS/ (lat+lon)
                    # Or other formats
                    print(f"[LocationExtractor] Found GPS tag '{key}': {gps_str[:50]}...")
                    # Could parse here if needed
            
            # Check stream tags
            for stream in metadata.get('streams', []):
                stream_tags = stream.get('tags', {})
                for key in gps_keys:
                    if key in stream_tags:
                        print(f"[LocationExtractor] Found GPS in stream: {key}")
        
    except FileNotFoundError:
        print("[LocationExtractor] ffprobe not found - video GPS extraction unavailable")
    except Exception as e:
        print(f"[LocationExtractor] Video GPS extraction error: {e}")
    
    # Fallback: Try extracting first frame and checking its EXIF
    try:
        import cv2
        cap = cv2.VideoCapture(video_path)
        ret, frame = cap.read()
        cap.release()
        
        if ret:
            # Save frame temporarily and extract location
            import tempfile
            with tempfile.NamedTemporaryFile(suffix='.jpg', delete=False) as tmp:
                cv2.imwrite(tmp.name, frame)
                result = extract_location(tmp.name)
                import os
                os.unlink(tmp.name)
                if result:
                    print("[LocationExtractor] Extracted GPS from video frame")
                    return result
    except Exception as e:
        print(f"[LocationExtractor] Video frame extraction error: {e}")
    
    return None


def extract_location(image_path):
    """
    Extract latitude and longitude from image/video EXIF metadata
    Tries multiple methods for robustness
    Supports both images and videos
    """
    print(f"[LocationExtractor] Processing: {image_path}")
    
    # Check if it's a video file
    video_extensions = ['.mp4', '.mov', '.avi', '.mkv', '.webm', '.m4v']
    is_video = any(image_path.lower().endswith(ext) for ext in video_extensions)
    
    if is_video:
        result = extract_location_from_video(image_path)
        if result:
            return result
    
    # Try primary method (exifread) - works for images and some video formats
    result = extract_location_with_exifread(image_path)
    if result:
        return result
    
    # Try fallback method (PIL) - images only
    if not is_video:
        print("[LocationExtractor] Trying PIL fallback...")
        result = extract_location_with_pil(image_path)
        if result:
            return result
    
    print("[LocationExtractor] No GPS data found")
    return None
