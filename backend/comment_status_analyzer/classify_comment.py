from text_cleaner import clean_text
from keywords import RESOLVED, IN_PROGRESS, NOT_RESOLVED

def classify_comment(comment):
    comment = clean_text(comment)

    for k in RESOLVED:
        if k in comment:
            return "resolved"

    for k in IN_PROGRESS:
        if k in comment:
            return "in_progress"

    for k in NOT_RESOLVED:
        if k in comment:
            return "not_resolved"

    return "unknown"
