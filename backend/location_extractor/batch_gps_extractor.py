"""
Batch GPS Extractor
Processes all images in uploads directory and extracts GPS metadata
"""
import sys
import json
import csv
from pathlib import Path
from datetime import datetime

# Add location_extractor to path
sys.path.insert(0, str(Path(__file__).parent))

from extract_location import extract_location
from reverse_geocode import convert_to_address
from location_validator import validate_location_data


class BatchGPSExtractor:
    """Batch processor for GPS extraction from uploaded images"""
    
    def __init__(self, uploads_dir, dry_run=False):
        self.uploads_dir = Path(uploads_dir)
        self.dry_run = dry_run
        self.results = []
        self.stats = {
            'total': 0,
            'with_gps': 0,
            'without_gps': 0,
            'errors': 0,
            'geocoded': 0,
            'geocode_failed': 0
        }
    
    def process_all_images(self):
        """Process all images in the uploads directory"""
        if not self.uploads_dir.exists():
            print(f"❌ Uploads directory not found: {self.uploads_dir}")
            return
        
        # Find all image files
        image_extensions = ['*.jpg', '*.jpeg', '*.JPG', '*.JPEG', '*.png', '*.PNG']
        images = []
        for ext in image_extensions:
            images.extend(self.uploads_dir.glob(ext))
        
        if not images:
            print(f"❌ No images found in {self.uploads_dir}")
            return
        
        print(f"\n🔍 Found {len(images)} images to process")
        print(f"{'='*60}")
        
        if self.dry_run:
            print("🔸 DRY RUN MODE - No database updates will be made")
            print(f"{'='*60}\n")
        
        # Process each image
        for idx, img_path in enumerate(images, 1):
            print(f"\n[{idx}/{len(images)}] Processing: {img_path.name}")
            self.process_single_image(img_path)
        
        # Print summary
        self.print_summary()
        
        # Generate reports
        if not self.dry_run:
            self.generate_reports()
    
    def process_single_image(self, image_path):
        """Process a single image and extract GPS data"""
        self.stats['total'] += 1
        
        result = {
            'filename': image_path.name,
            'path': str(image_path),
            'processed_at': datetime.now().isoformat(),
            'has_gps': False,
            'latitude': None,
            'longitude': None,
            'address': None,
            'validation_status': 'unknown',
            'error': None
        }
        
        try:
            # Extract GPS
            location = extract_location(str(image_path))
            
            if location:
                self.stats['with_gps'] += 1
                result['has_gps'] = True
                result['latitude'] = location['latitude']
                result['longitude'] = location['longitude']
                
                # Validate
                validation = validate_location_data(location)
                result['validation_status'] = 'valid' if validation['valid'] else 'invalid'
                
                if validation['valid']:
                    print(f"  ✅ GPS: ({location['latitude']:.6f}, {location['longitude']:.6f})")
                    
                    # Try reverse geocoding
                    try:
                        address = convert_to_address(location['latitude'], location['longitude'])
                        if address:
                            self.stats['geocoded'] += 1
                            result['address'] = address
                            print(f"  📍 Address: {address}")
                        else:
                            self.stats['geocode_failed'] += 1
                            print(f"  ⚠️  Geocoding failed")
                    except Exception as e:
                        self.stats['geocode_failed'] += 1
                        result['error'] = f"Geocoding error: {str(e)}"
                        print(f"  ⚠️  Geocoding error: {e}")
                else:
                    print(f"  ❌ Invalid GPS data: {validation['errors']}")
                    result['error'] = ', '.join(validation['errors'])
            else:
                self.stats['without_gps'] += 1
                print(f"  ⚪ No GPS metadata")
        
        except Exception as e:
            self.stats['errors'] += 1
            result['error'] = str(e)
            print(f"  ❌ Error: {e}")
        
        self.results.append(result)
    
    def print_summary(self):
        """Print processing summary"""
        print(f"\n{'='*60}")
        print("BATCH PROCESSING SUMMARY")
        print(f"{'='*60}")
        print(f"Total images processed: {self.stats['total']}")
        print(f"✅ Images with GPS: {self.stats['with_gps']} ({self.stats['with_gps']/self.stats['total']*100:.1f}%)" if self.stats['total'] > 0 else "✅ Images with GPS: 0")
        print(f"⚪ Images without GPS: {self.stats['without_gps']} ({self.stats['without_gps']/self.stats['total']*100:.1f}%)" if self.stats['total'] > 0 else "⚪ Images without GPS: 0")
        print(f"📍 Successfully geocoded: {self.stats['geocoded']}")
        print(f"⚠️  Geocoding failed: {self.stats['geocode_failed']}")
        print(f"❌ Errors: {self.stats['errors']}")
        print(f"{'='*60}")
    
    def generate_reports(self):
        """Generate JSON and CSV reports"""
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        
        # JSON report
        json_file = self.uploads_dir.parent / f"gps_extraction_report_{timestamp}.json"
        with open(json_file, 'w') as f:
            json.dump({
                'summary': self.stats,
                'results': self.results
            }, f, indent=2)
        print(f"\n📄 JSON report saved: {json_file}")
        
        # CSV report (only images with GPS)
        csv_file = self.uploads_dir.parent / f"gps_locations_{timestamp}.csv"
        with open(csv_file, 'w', newline='', encoding='utf-8') as f:
            writer = csv.DictWriter(f, fieldnames=['filename', 'latitude', 'longitude', 'address', 'validation_status'])
            writer.writeheader()
            for result in self.results:
                if result['has_gps']:
                    writer.writerow({
                        'filename': result['filename'],
                        'latitude': result['latitude'],
                        'longitude': result['longitude'],
                        'address': result['address'] or 'N/A',
                        'validation_status': result['validation_status']
                    })
        print(f"📄 CSV report saved: {csv_file}")


def main():
    """Main entry point"""
    import argparse
    
    parser = argparse.ArgumentParser(description='Batch GPS extraction from uploaded images')
    parser.add_argument('--uploads-dir', default='../../backend/uploads', 
                       help='Path to uploads directory')
    parser.add_argument('--dry-run', action='store_true',
                       help='Run without making database changes')
    
    args = parser.parse_args()
    
    extractor = BatchGPSExtractor(args.uploads_dir, dry_run=args.dry_run)
    extractor.process_all_images()


if __name__ == "__main__":
    main()
