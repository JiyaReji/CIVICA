from transformers import pipeline
import warnings
import os

# Suppress warnings
warnings.filterwarnings("ignore")
os.environ["TOKENIZERS_PARALLELISM"] = "false"

# Load pretrained sentiment analysis model
# Using a model specifically trained for sentiment analysis
try:
    sentiment_pipeline = pipeline(
        "sentiment-analysis",
        model="cardiffnlp/twitter-roberta-base-sentiment-latest",
        return_all_scores=True
    )
    model_type = "twitter-roberta"
except Exception as e:
    # Fallback to a simpler model if the above fails
    try:
        sentiment_pipeline = pipeline(
            "sentiment-analysis",
            model="distilbert-base-uncased-finetuned-sst-2-english",
            return_all_scores=True
        )
        model_type = "distilbert"
    except Exception:
        # Final fallback
        sentiment_pipeline = pipeline("sentiment-analysis", return_all_scores=True)
        model_type = "default"

def get_sentiment(comment):
    """
    Analyze sentiment using a pretrained transformer model.
    Returns: (sentiment_label, polarity_score)
    """
    if not comment or not comment.strip():
        return "neutral", 0.0
    
    try:
        # Get all sentiment scores
        results = sentiment_pipeline(comment)[0]
        
        # Handle different model output formats
        if isinstance(results, list):
            # Multiple labels returned
            scores_dict = {}
            for item in results:
                label = item['label'].lower()
                score = item['score']
                scores_dict[label] = score
            
            # Determine sentiment based on scores
            positive_score = 0.0
            negative_score = 0.0
            neutral_score = 0.0
            
            for label, score in scores_dict.items():
                if 'positive' in label or 'pos' in label or '1' in label:
                    positive_score = score
                elif 'negative' in label or 'neg' in label or '0' in label:
                    negative_score = score
                elif 'neutral' in label or 'neu' in label:
                    neutral_score = score
            
            # Return the highest scoring sentiment
            if positive_score > negative_score and positive_score > neutral_score:
                return "positive", positive_score
            elif negative_score > positive_score and negative_score > neutral_score:
                return "negative", -negative_score  # Negative polarity
            else:
                return "neutral", neutral_score - 0.5  # Convert to -0.5 to 0.5 range
        else:
            # Single result format
            label = results['label'].lower()
            score = results['score']
            
            if 'positive' in label or 'pos' in label or '1' in label:
                return "positive", score
            elif 'negative' in label or 'neg' in label or '0' in label:
                return "negative", -score
            else:
                return "neutral", score - 0.5
                
    except Exception as e:
        # Fallback to neutral if analysis fails
        return "neutral", 0.0
