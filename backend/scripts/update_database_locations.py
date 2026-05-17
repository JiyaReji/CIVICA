"""
Database Update Script for GPS Locations
Updates existing issue records with GPS data extracted from images
"""
import sys
import os
from pathlib import Path

# Add backend to path
backend_dir = Path(__file__).parent.parent
sys.path.insert(0, str(backend_dir))

from sqlalchemy.orm import Session
from app.models import models, database
from location_extractor.extract_location import extract_location
from location_extractor.reverse_geocode import convert_to_address
from location_extractor.location_validator import validate_location_data


def update_issue_locations(dry_run=False):
    """
    Update database with GPS locations from images
    
    Args:
        dry_run: If True, don't commit changes to database
    """
    db: Session = next(database.get_db())
    
    try:
        # Find issues with images but no GPS data
        issues_to_update = db.query(models.Issue).filter(
            models.Issue.image_url.isnot(None),
            models.Issue.latitude.is_(None)
        ).all()
        
        print(f"\n🔍 Found {len(issues_to_update)} issues with images but no GPS data")
        
        if not issues_to_update:
            print("✅ All issues with images already have GPS data!")
            return
        
        if dry_run:
            print("🔸 DRY RUN MODE - No database updates will be made\n")
        
        updated_count = 0
        failed_count = 0
        
        for idx, issue in enumerate(issues_to_update, 1):
            print(f"\n[{idx}/{len(issues_to_update)}] Processing Issue #{issue.id}")
            print(f"  Image: {issue.image_url}")
            
            # Check if image file exists
            if not os.path.exists(issue.image_url):
                print(f"  ⚠️  Image file not found: {issue.image_url}")
                failed_count += 1
                continue
            
            # Extract GPS
            location = extract_location(issue.image_url)
            
            if location:
                # Validate
                validation = validate_location_data(location)
                if not validation['valid']:
                    print(f"  ❌ Invalid GPS data: {validation['errors']}")
                    failed_count += 1
                    continue
                
                lat = location['latitude']
                lon = location['longitude']
                print(f"  ✅ GPS: ({lat:.6f}, {lon:.6f})")
                
                # Try reverse geocoding
                address = None
                try:
                    address = convert_to_address(lat, lon)
                    if address:
                        print(f"  📍 Address: {address}")
                except Exception as e:
                    print(f"  ⚠️  Geocoding failed: {e}")
                
                # Update database
                if not dry_run:
                    issue.latitude = lat
                    issue.longitude = lon
                    if address:
                        # Update address if we got one and current is unknown
                        if not issue.address or "Unknown" in issue.address:
                            issue.address = address
                    
                    db.commit()
                    print(f"  💾 Database updated")
                else:
                    print(f"  🔸 Would update: lat={lat:.6f}, lon={lon:.6f}, address={address}")
                
                updated_count += 1
            else:
                print(f"  ⚪ No GPS metadata in image")
                failed_count += 1
        
        # Summary
        print(f"\n{'='*60}")
        print("UPDATE SUMMARY")
        print(f"{'='*60}")
        print(f"Total issues processed: {len(issues_to_update)}")
        print(f"✅ Successfully updated: {updated_count}")
        print(f"❌ Failed/No GPS: {failed_count}")
        print(f"{'='*60}")
        
        if dry_run:
            print("\n🔸 DRY RUN - No changes were committed to database")
        else:
            print("\n✅ Database updates committed successfully")
    
    finally:
        db.close()


def main():
    """Main entry point"""
    import argparse
    
    parser = argparse.ArgumentParser(description='Update database with GPS locations from images')
    parser.add_argument('--dry-run', action='store_true',
                       help='Run without committing database changes')
    
    args = parser.parse_args()
    
    print("="*60)
    print("DATABASE GPS LOCATION UPDATER")
    print("="*60)
    
    update_issue_locations(dry_run=args.dry_run)


if __name__ == "__main__":
    main()
