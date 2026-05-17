from sentence_transformers import SentenceTransformer
from sklearn.metrics.pairwise import cosine_similarity
import numpy as np

# Load a lightweight, fast model
model = SentenceTransformer("all-MiniLM-L6-v2")

# Comprehensive label texts that capture various ways people express status
LABEL_TEXTS = {
    "resolved": [
        "The issue has been fixed and resolved successfully",
        "The problem is solved and completed",
        "Great job well done excellent work",
        "Congratulations the work is finished",
        "Issue resolved problem fixed completed",
        "Thank you for fixing this successfully",
        "Amazing work everything is working now",
        "Perfect solution issue is resolved"
    ],
    "under development": [
        "The issue is currently being worked on",
        "Work is in progress ongoing development",
        "They are working on it now",
        "The problem is being addressed",
        "Development is underway",
        "Work started and progressing",
        "Currently under development",
        "In the process of fixing"
    ],
    "not resolved": [
        "The issue has not been resolved yet",
        "No action has been taken",
        "They don't even take any action",
        "Nothing has been done about this",
        "The problem still exists",
        "No response no action ignored",
        "Issue remains unresolved",
        "Government is not doing anything"
    ]
}

# Encode all label texts and average them for better representation
label_embeddings = {}
for label, texts in LABEL_TEXTS.items():
    embeddings = [model.encode(text) for text in texts]
    # Average the embeddings for better semantic representation
    label_embeddings[label] = np.mean(embeddings, axis=0)

def semantic_status(comment):
    comment_embedding = model.encode(comment)
    # Ensure embeddings are 2D for cosine_similarity
    scores = {}
    for label, emb in label_embeddings.items():
        if emb.ndim == 1:
            emb = emb.reshape(1, -1)
        score = cosine_similarity([comment_embedding], emb)[0][0]
        scores[label] = score
    best_label = max(scores, key=scores.get)
    return best_label, scores[best_label]
