
import os
import sys
from unittest.mock import MagicMock

# Add backend to path
sys.path.append(os.path.abspath(os.path.dirname(__file__)))

from app.services.integration_service import analyze_complaint_text

def test_refinement():
    print("Testing Issue Description Refinement...")
    
    scenarios = [
        {
            "name": "Full info (Text + Location)",
            "text": "There is a big pothole here",
            "location": "Vazhakulam, Ernakulam"
        },
        {
            "name": "Missing location in prompt (Fail-safe check)",
            "text": "Overflowing garbage bin near the bus stand",
            "location": "Aluva, Kerala"
        },
        {
            "name": "Unknown location",
            "text": "Broken streetlight in front of my house",
            "location": "Unknown Location"
        }
    ]
    
    for scenario in scenarios:
        print(f"\n--- Scenario: {scenario['name']} ---")
        print(f"Input Text: {scenario['text']}")
        print(f"Input Location: {scenario['location']}")
        
        try:
            result = analyze_complaint_text(scenario['text'], scenario['location'])
            print(f"Refined Text: {result['refined_text']}")
            
            # Validation
            if scenario['location'] != "Unknown Location":
                if scenario['location'].lower() in result['refined_text'].lower():
                    print("✅ Location included successfully.")
                else:
                    print("❌ Location missing from refined text!")
            else:
                print("ℹ️ Location was unknown as expected.")
                
            if "reported:" in result['refined_text'].lower():
                print("✅ Correct prefix found.")
            else:
                print("❌ Missing correct prefix!")
                
        except Exception as e:
            print(f"Error testing scenario: {e}")

if __name__ == "__main__":
    # Mock Gemini if API key might be missing for simple logic check
    # But here we want to test REFLINE_TEXT logic which needs real Gemini if possible.
    # If it fails, it falls back to NLP module which we also want to verify.
    test_refinement()
