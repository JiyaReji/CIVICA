# ai_test.py
# ----------------------------------------
# CIVICA AI Complaint Processor (FINAL)
# Text + Audio NLP System
# ----------------------------------------

import uuid
import csv
import os
from termcolor import colored

from nlp_pipeline import process_text_input, process_audio_file


# ---------------------------
# CSV Save Utility
# ---------------------------
def save_to_csv(data, filename):
    file_exists = os.path.isfile(filename)
    with open(filename, mode="a", newline="", encoding="utf-8") as file:
        writer = csv.DictWriter(file, fieldnames=data.keys())
        if not file_exists:
            writer.writeheader()
        writer.writerow(data)


# ---------------------------
# Department Routing
# ---------------------------
def route_to_department(result):
    dept_files = {
        "Road": "road_dept.csv",
        "Water": "water_dept.csv",
        "Waste": "waste_dept.csv",
        "Electricity": "electricity_dept.csv",
        "Safety": "safety_dept.csv"
    }

    filename = dept_files.get(result["category"], "general_dept.csv")

    entry = {
        "Complaint_ID": result["id"],
        "Complaint_Text": result["refined_text"],
        "Priority": result["urgency"],
        "Status": "Pending"
    }

    save_to_csv(entry, filename)


# ---------------------------
# MAIN PROGRAM
# ---------------------------
if __name__ == "__main__":

    print(colored("\n🏙️  CIVICA AI Complaint Processor (NLP Module)", "cyan", attrs=["bold"]))
    print("----------------------------------------")

    mode = input("Choose input mode ('text' or 'audio'): ").strip().lower()
    complaint_id = str(uuid.uuid4())

    # -------- TEXT MODE --------
    if mode == "text":
        text = input("Enter complaint text (English): ").strip()
        location = input("Enter location: ").strip()

        result = process_text_input(text, location)
        display_text = text

    # -------- AUDIO MODE --------
    elif mode == "audio":
        audio_path = input("Enter audio file path (wav/mp3): ").strip()
        location = input("Enter location (optional, press Enter to auto-detect): ").strip()

        result = process_audio_file(audio_path, location)
        display_text = result["original_text"]

    else:
        print(colored("❌ Invalid mode selected.", "red"))
        exit(1)

    # ---------------------------
    # Attach Complaint ID
    # ---------------------------
    result["id"] = complaint_id

    # ---------------------------
    # Save to CSVs
    # ---------------------------
    save_to_csv(result, "complaints.csv")

    authority_entry = {
        "Complaint_ID": complaint_id,
        "Department": result["category"],
        "Location": result.get("location", "Unknown"),
        "Complaint_Text": result["refined_text"],
        "Original_Problem": result.get("original_text", ""), # Identifying the core problem input
        "Priority": result["urgency"],
        "Status": "Pending"
    }

    save_to_csv(authority_entry, "authority_inbox.csv")
    route_to_department(result)

    # ---------------------------
    # DISPLAY OUTPUT
    # ---------------------------
    print(colored("\n✅ Complaint Processed Successfully!", "green", attrs=["bold"]))
    print("----------------------------------------")

    print("🆔 Complaint ID:", colored(complaint_id, "cyan"))

    print("\n🌍 Complaint (as received):")
    print(colored(display_text, "white"))

    print("\n📝 Official Complaint Draft (English):")
    print(colored(result["refined_text"], "white"))

    print("\n📂 Department:", colored(result["category"], "magenta"))
    print(f"📊 Confidence Score: {result['confidence']:.2f}")
    print(f"🧠 Sentiment: {result['sentiment']} ({result['sentiment_score']:.3f})")

    urgency_level = result["urgency"]
    if urgency_level == "CRITICAL":
        print(colored("\n🚨 PRIORITY: CRITICAL (IMMEDIATE INTERVENTION REQUIRED)", "red", attrs=["bold", "blink"]))
    elif urgency_level == "HIGH":
        print(colored("\n⚠️ PRIORITY: HIGH (Action required 24-48h)", "yellow", attrs=["bold"]))
    else:
        print(colored("\nℹ️ PRIORITY: NORMAL", "blue"))

    print(colored("\nSaved: complaints.csv, authority_inbox.csv, and department file.", "green"))
    print(colored("Thank you for helping make your city better! 🌍", "cyan"))
