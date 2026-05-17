from semantic_classifier import semantic_status
from sentiment_analyzer import get_sentiment
import re

def get_issue_status(comments):
    """
    Intelligently combines sentiment analysis and semantic classification
    to determine the actual status from the comment content.
    """
    final_labels = []

    for comment in comments:
        comment_lower = comment.lower()
        
        # Get semantic classification
        semantic_label, semantic_score = semantic_status(comment)
        
        # Get sentiment analysis
        sentiment_label, sentiment_polarity = get_sentiment(comment)
        
        # Check for explicit completion/positive words (priority order matters)
        completion_words = ['congratulations', 'congrats', 'great job', 'well done', 'excellent', 
                           'amazing', 'perfect', 'thank you', 'thanks', 'appreciate', 'result',
                           'completed', 'finished', 'done', 'solved', 'fixed', 'resolved',
                           'good work', 'nice work', 'awesome', 'fantastic', 'brilliant']
        has_completion_word = any(word in comment_lower for word in completion_words)
        
        # Check for explicit inaction/negative words
        inaction_words = ["don't", "don't even", "no action", "not doing", "ignored", 
                         "nothing", "no response", "not taken", "still pending"]
        has_inaction_word = any(word in comment_lower for word in inaction_words)
        
        # Check for progress words
        progress_words = ["in progress", "work in progress", "under development", "working on",
                         "being worked", "currently", "ongoing", "development"]
        has_progress_word = any(word in comment_lower for word in progress_words)
        
        # Priority-based decision making
        if has_completion_word:
            # Explicit completion words = resolved (regardless of sentiment, as these indicate satisfaction/completion)
            final_labels.append("resolved")
        elif has_inaction_word or (sentiment_label == "negative" and sentiment_polarity < -0.2):
            # Explicit inaction or strong negative sentiment = not resolved
            final_labels.append("not_resolved")
        elif has_progress_word and not has_completion_word:
            # Explicit progress words without completion = under development
            final_labels.append("in_progress")
        elif sentiment_label == "positive" and sentiment_polarity > 0.2:
            # Positive sentiment (congratulations, great job, etc.) = resolved
            final_labels.append("resolved")
        elif sentiment_label == "negative" and sentiment_polarity < -0.2:
            # Negative sentiment = not resolved
            final_labels.append("not_resolved")
        elif semantic_label == "resolved" and semantic_score > 0.45:
            # High semantic similarity to resolved = resolved
            final_labels.append("resolved")
        elif semantic_label == "not resolved" and semantic_score > 0.45:
            # High semantic similarity to not resolved = not resolved
            final_labels.append("not_resolved")
        elif semantic_label == "under development" and semantic_score > 0.4 and not sentiment_label == "positive":
            # Semantic match for in-progress (unless positive sentiment) = under development
            final_labels.append("in_progress")
        elif sentiment_label == "positive":
            # Any positive sentiment = resolved
            final_labels.append("resolved")
        elif semantic_label == "resolved":
            # Semantic match for resolved
            final_labels.append("resolved")
        elif semantic_label == "under development":
            # Semantic match for under development
            final_labels.append("in_progress")
        else:
            # Default to not resolved if unclear
            final_labels.append("not_resolved")

    # Return the most common or highest priority label
    if "resolved" in final_labels:
        return "Resolved"
    if "in_progress" in final_labels:
        return "Under Development"
    return "Not Resolved"
