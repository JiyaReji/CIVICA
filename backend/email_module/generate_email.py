import os
from dotenv import load_dotenv

dotenv_path = os.path.join(os.path.dirname(__file__), ".env")
load_dotenv(dotenv_path)

_client = None
def _get_client():
    global _client
    if _client is None:
        try:
            from groq import Groq
            api_key = os.getenv("GROQ_API_KEY")
            _client = Groq(api_key=api_key) if api_key else None
        except Exception:
            _client = None
    return _client

def _is_generic_description(desc: str) -> bool:
    """True when description is empty, a placeholder, or an AI/BLIP-generated caption."""
    if not desc or not desc.strip():
        return True
    d = desc.strip().lower()
    # Known static placeholders
    placeholders = (
        "photo or media uploaded for civic issue",
        "automatic image captioning unavailable",
        "photo or media uploaded",
    )
    if d in placeholders or (d.startswith("photo or media uploaded") and len(d) < 80):
        return True
    # BLIP / NLP auto-generated captions and refined text - not real user input
    ai_prefixes = (
        "a civic infrastructure problem",
        "civic infrastructure problem",
        "a public issue has been reported",
        "photo of a civic",
        "image of a civic",
    )
    if any(d.startswith(p) for p in ai_prefixes):
        return True
    
    # Catch any leftover partial string from the prompt
    if "infrastructure problem such as a damaged road" in d:
        return True

    # Catch partial hallucinated leftovers
    if len(d) <= 25 and ("town of" in d or "city of" in d or d.startswith("s, ")):
        return True

    # BLIP hallucinations often contain "stock photo"
    if "stock photo" in d:
        return True
    return False


_ISSUE_ANALYSIS = {
    "Water Leak": (
        "This water leak likely stems from aging pipeline infrastructure, corroded pipe joints, or excessive water pressure causing a burst. "
        "The uncontrolled discharge of water poses an immediate public hazard — the wet and slippery road surface increases the risk of vehicle skidding and pedestrian falls. "
        "Persistent leakage may also erode the road foundation beneath the surface, leading to road subsidence and pothole formation. "
        "Furthermore, if the leaking pipe is part of the drinking water supply network, there is a serious risk of contamination from road runoff, posing a direct public health threat."
    ),
    "Pothole": (
        "The pothole has developed due to prolonged wear of the road surface, water seepage into the base layers, or inadequate road construction and maintenance. "
        "Its presence on a public road is an immediate safety hazard for two-wheelers, cyclists, and pedestrians, and can cause sudden vehicle damage or loss of control. "
        "If left unrepaired, the pothole will expand with rain and traffic, potentially causing accidents, vehicle axle damage, and injury to pedestrians. "
        "High traffic volume further accelerates the degradation of the surrounding road surface."
    ),
    "Waste Management": (
        "The accumulation of garbage has occurred due to irregular waste collection, public littering, or overflow of municipal waste bins. "
        "Open waste heaps are a severe public health hazard — they breed disease-carrying insects such as mosquitoes and flies, and emit foul odors affecting the surrounding community. "
        "Stagnant water collecting around the waste can become a breeding ground for vector-borne diseases such as dengue and malaria. "
        "Additionally, uncollected waste may block stormwater drains, increasing the risk of flooding during rainfall."
    ),
    "Electrical Issue": (
        "The reported electrical fault, such as hanging wires, damaged poles, or exposed connections, is most likely caused by storm damage, ageing infrastructure, or vehicular impact. "
        "Exposed live wires on or near public spaces pose an extreme electrocution risk to pedestrians, children, and workers in the vicinity. "
        "There is also a risk of sparking leading to fire, particularly near dry vegetation or flammable materials. "
        "Immediate isolation and repair of the fault is critical to prevent injury or loss of life."
    ),
    "Streetlight Issue": (
        "The streetlight malfunction is likely caused by electrical circuit failure, burnt-out lamps, or damage to the underground cabling system. "
        "Poorly lit streets significantly increase the risk of road accidents and pedestrian injuries during nighttime hours. "
        "The lack of lighting also creates a security risk by providing cover for criminal activity in the affected area. "
        "Prolonged non-functioning of streetlights lowers the quality of life and reduces public confidence in civic infrastructure."
    ),
    "Drainage Problem": (
        "The drainage issue is likely caused by blocked or broken underground drains, accumulated silt, or improper drainage design. "
        "Stagnant water on roads and footpaths creates immediate hazards for commuters and pedestrians, especially during the monsoon season. "
        "Unresolved drainage failures lead to waterlogging, which weakens road structures and damages adjacent buildings' foundations over time. "
        "Waterlogged areas are also a hotspot for mosquito breeding and the spread of waterborne diseases."
    ),
    "Road Crack": (
        "The road crack has developed due to repeated heavy vehicle loads, thermal expansion and contraction, or water infiltration weakening the sub-base. "
        "Even minor surface cracks allow water to penetrate and destabilize the road base, accelerating the formation of potholes. "
        "The uneven road surface is a hazard to two-wheeler riders and can cause vehicles to swerve unexpectedly. "
        "Without timely repair, the cracked section will rapidly deteriorate, requiring far more extensive and expensive road reconstruction."
    ),
    "Fire Hazard": (
        "The reported fire hazard poses an extreme and immediate risk to life, property, and the surrounding environment. "
        "If not contained urgently, the fire or hazardous condition can spread to adjacent structures, vehicles, and vegetation. "
        "Smoke and fumes from burning materials pose serious respiratory health risks to nearby residents, especially children and the elderly. "
        "Immediate intervention by fire safety authorities is critical to prevent irreversible damage."
    ),
    "Tree Obstruction": (
        "The fallen or overhanging tree is likely the result of storm damage, disease, root failure, or old age. "
        "A large fallen tree blocking a road or footpath poses an immediate road safety hazard, potentially causing vehicle collisions or injury to pedestrians. "
        "Overhanging branches near electrical lines also risk tangling with power cables, creating an electrocution or fire risk. "
        "Prompt removal of the obstruction is required to restore safe passage and prevent further incidents."
    ),
}


def _get_issue_analysis(issue_type: str) -> str:
    """Return a detailed cause/danger/effect analysis paragraph for a given issue type."""
    for key, text in _ISSUE_ANALYSIS.items():
        if key.lower() in issue_type.lower() or issue_type.lower() in key.lower():
            return text
    return (
        "This civic issue poses a potential risk to public safety, infrastructure integrity, and the quality of life of residents in the affected area. "
        "The problem may worsen significantly if not addressed promptly, leading to greater damage and higher repair costs. "
        "Immediate inspection and corrective action by the relevant department is strongly recommended."
    )


def _deduplicate_words(text: str) -> str:
    """Remove consecutive duplicate words (case-insensitive) to fix AI stuttering."""
    if not text:
        return text
    lines = []
    for line in text.split('\n'):
        words = line.split()
        if not words:
            lines.append('')
            continue
        result = [words[0]]
        for i in range(1, len(words)):
            if words[i].lower() != words[i-1].lower():
                result.append(words[i])
        lines.append(' '.join(result))
    return '\n'.join(lines)


def _fallback_email(issue_type: str, location: str, description: str = None, user_name: str = None) -> str:
    """Generate a detailed formal fallback email using built-in issue analysis. No API required."""
    desc = _deduplicate_words((description or "").strip())
    use_generic = _is_generic_description(desc)
    analysis = _get_issue_analysis(issue_type)

    return (
        f"Respected Sir/Madam,\n\n"
        f"Subject: Formal Complaint – {issue_type} at {location}\n\n"
        f"This is to bring to your immediate attention that a formal complaint regarding a {issue_type} has been lodged "
        f"and is being forwarded to your department for prompt investigation and necessary action.\n\n"
        f"────────────────────────────────────────\n"
        f"ISSUE TYPE: {issue_type}\n"
        f"LOCATION:   {location}\n"
        f"────────────────────────────────────────\n\n"
        f"COMPLAINT DETAILS:\n"
        f"A case of {issue_type} has been reported at {location}. "
        + (f"The following details have been reported: {desc} " if not use_generic else "") + "\n\n"
        f"{analysis}\n\n"
        f"In light of the above, we strongly urge your department to immediately depute officers for an on-site inspection at {location} and initiate all necessary corrective and remedial measures at the earliest. "
        f"We also request that the status of action taken be communicated back to our office within a reasonable timeframe.\n\n"
        f"Thanking you,\n"
        f"CIVICA"
    )



def generate_email(issue_type, location, description=None, user_name=None):
    """Generate formal complaint email. Never fails - uses fallback on API error."""
    issue_type = issue_type or "General Complaint"
    location = location or "Location not specified"
    description = description or ""

    try:
        client = _get_client()
        if not client:
            return _fallback_email(issue_type, location, description, user_name)

        prompt_content = f"Issue Type: {issue_type}\nLocation: {location}\n"
        if user_name:
            prompt_content += f"Complainant Name: {user_name}\n"
            
        complaint_for_prompt = (description or "").strip()
        if complaint_for_prompt:
            prompt_content += f"Reported Problem: {complaint_for_prompt}\n"
        prompt_content += "Now generate the full formal complaint email body as instructed."

        completion = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {
                    "role": "system",
                    "content": (
                        "You are drafting a formal government complaint email for a Kerala civic authority. Use this EXACT format and produce DETAILED content.\n\n"
                        "STRUCTURE:\n\n"
                        "Respected Sir/Madam,\n\n"
                        "Subject: Formal Complaint – [Issue Type] at [Location]\n\n"
                        "This is to bring to your immediate attention that a formal complaint of [Issue Type] has been reported "
                        "and is being forwarded to your department for prompt investigation and necessary action.\n\n"
                        "────────────────────────────────────────\n"
                        "ISSUE TYPE: [Issue Type]\n"
                        "LOCATION:   [Location]\n"
                        "────────────────────────────────────────\n\n"
                        "COMPLAINT DETAILS:\n"
                        "[Write 3-5 DETAILED sentences here. You MUST include:\n"
                        " 1. A clear description of the specific issue reported.\n"
                        " 2. What may have caused this issue (infrastructure failure, neglect, weather, etc.).\n"
                        " 3. How dangerous this is to the public (safety risk, health hazard, traffic risk, etc.).\n"
                        " 4. The negative effects it will cause if left unresolved (accidents, contamination, road damage, etc.).\n"
                        "Write in formal, official, analytical prose. Do NOT use bullet points.]\n\n"
                        "We request your department to immediately depute officers for on-site inspection and initiate necessary corrective action at the earliest. "
                        "Kindly inform our office regarding the status of action taken.\n\n"
                        "Thanking you,\n"
                        "CIVICA\n\n"
                        "RULES: Formal government tone. No bullet points. No mentions of the CIVICA system or platform by name in the body. Do not include complainant names. The COMPLAINT DETAILS must be analytical and rich with 3-5 sentences as described above. "
                        "CRITICAL: Avoid any repetitive phrasing, looping text, or stuttering words like 'since since since'. Maintain natural, authoritative, and professional prose."
                    )

                },
                {
                    "role": "user",
                    "content": prompt_content
                }
            ]
        )
        content = completion.choices[0].message.content
        return content.strip() if content else _fallback_email(issue_type, location, description, user_name)
    except Exception as e:
        print(f"[generate_email] API error, using fallback: {e}")
        return _fallback_email(issue_type, location, description, user_name)

def extract_location_from_text(text):
    if not text:
        return None
    client = _get_client()
    if not client:
        return None
    completion = client.chat.completions.create(
        model="llama-3.3-70b-versatile",
        messages=[
            {
                "role": "system",
                "content": (
                    "You are a location extractor. Given a text description of a civic issue, "
                    "extract the specific location name or address mentioned.\n"
                    "RULES:\n"
                    "1. Return ONLY the location name/address string.\n"
                    "2. If no location is mentioned, return 'Unknown'.\n"
                    "3. Do not include any other text or explanation."
                )
            },
            {
                "role": "user",
                "content": f"Extract location from: {text}"
            }
        ]
    )

    location_raw = completion.choices[0].message.content
    print(f"RAW AI RESPONSE: '{location_raw}'", flush=True)
    location = location_raw.strip()
    return location if location.lower() != "unknown" else None
