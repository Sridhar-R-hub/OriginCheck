from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import re
import string
from pathlib import Path
from pydantic import BaseModel
from typing import List, Dict
from emergentintegrations.llm.chat import LlmChat, UserMessage
import asyncio

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# =========================
# Models
# =========================

class PlagiarismCheckRequest(BaseModel):
    source_text: str
    comparison_text: str

class MatchedSegment(BaseModel):
    text: str
    start: int
    end: int

class PlagiarismCheckResponse(BaseModel):
    similarity_score: float
    source_matches: List[MatchedSegment]
    comparison_matches: List[MatchedSegment]

class ParaphraseRequest(BaseModel):
    original_text: str

class ParaphraseResponse(BaseModel):
    rewritten_text: str

# =========================
# Plagiarism Checker Functions
# =========================

def clean_text(text: str) -> str:
    """Convert to lowercase and remove punctuation."""
    text = text.lower()
    text = text.translate(str.maketrans('', '', string.punctuation))
    return text

def generate_ngrams(text: str, n: int = 3) -> set:
    """Generate n-grams from text."""
    cleaned = clean_text(text)
    words = cleaned.split()
    ngrams = set()
    for i in range(len(words) - n + 1):
        ngram = ' '.join(words[i:i+n])
        ngrams.add(ngram)
    return ngrams

def jaccard_similarity(set_a: set, set_b: set) -> float:
    """Calculate Jaccard similarity between two sets."""
    if not set_a and not set_b:
        return 0.0
    intersection = len(set_a & set_b)
    union = len(set_a | set_b)
    return (intersection / union) * 100 if union > 0 else 0.0

def find_matching_segments(text: str, matching_ngrams: set, n: int = 3) -> List[MatchedSegment]:
    """Find positions of matching n-grams in the original text."""
    cleaned = clean_text(text)
    words = cleaned.split()
    original_words = text.split()
    
    matches = []
    seen_positions = set()
    
    for i in range(len(words) - n + 1):
        ngram = ' '.join(words[i:i+n])
        if ngram in matching_ngrams and i not in seen_positions:
            # Find the position in original text
            start_idx = i
            end_idx = i + n
            
            # Get the original text segment (with original casing)
            matched_text = ' '.join(original_words[start_idx:end_idx])
            
            # Calculate character positions
            char_start = len(' '.join(original_words[:start_idx]))
            if start_idx > 0:
                char_start += 1  # Account for space
            char_end = char_start + len(matched_text)
            
            matches.append(MatchedSegment(
                text=matched_text,
                start=char_start,
                end=char_end
            ))
            
            # Mark these positions as seen
            for j in range(i, i + n):
                seen_positions.add(j)
    
    return matches

# =========================
# Routes
# =========================

@api_router.get("/")
async def root():
    return {"message": "Plagiarism Detection API"}

@api_router.post("/check-plagiarism", response_model=PlagiarismCheckResponse)
async def check_plagiarism(request: PlagiarismCheckRequest):
    """
    Check plagiarism between two texts using algorithmic approach.
    Uses 3-word n-grams and Jaccard similarity.
    """
    try:
        if not request.source_text.strip() or not request.comparison_text.strip():
            raise HTTPException(status_code=400, detail="Both texts must be provided")
        
        # Generate n-grams for both texts
        source_ngrams = generate_ngrams(request.source_text, n=3)
        comparison_ngrams = generate_ngrams(request.comparison_text, n=3)
        
        # Calculate similarity
        similarity = jaccard_similarity(source_ngrams, comparison_ngrams)
        
        # Find matching segments
        matching_ngrams = source_ngrams & comparison_ngrams
        source_matches = find_matching_segments(request.source_text, matching_ngrams, n=3)
        comparison_matches = find_matching_segments(request.comparison_text, matching_ngrams, n=3)
        
        return PlagiarismCheckResponse(
            similarity_score=round(similarity, 2),
            source_matches=source_matches,
            comparison_matches=comparison_matches
        )
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Error in plagiarism check: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/paraphrase", response_model=ParaphraseResponse)
async def paraphrase_text(request: ParaphraseRequest):
    """
    Paraphrase text using Gemini API with exponential backoff.
    """
    try:
        if not request.original_text.strip():
            raise HTTPException(status_code=400, detail="Text to paraphrase must be provided")
        
        # Get API key from environment
        api_key = os.environ.get('EMERGENT_LLM_KEY')
        if not api_key:
            raise HTTPException(status_code=500, detail="API key not configured")
        
        # Initialize LLM Chat with system instruction
        system_message = (
            "Act as a professional, human copyeditor specializing in academic integrity. "
            "Your task is to rewrite the user-provided text entirely. "
            "Focus on dramatically changing sentence structure, syntax, and vocabulary "
            "while meticulously preserving the core meaning and academic tone. "
            "The output must be completely original and natural-sounding, suitable for final publication."
        )
        
        # Implement exponential backoff
        max_retries = 3
        base_delay = 1
        
        for attempt in range(max_retries):
            try:
                chat = LlmChat(
                    api_key=api_key,
                    session_id="paraphrase-session",
                    system_message=system_message
                ).with_model("gemini", "gemini-2.5-flash-preview-09-2025")
                
                user_message = UserMessage(text=request.original_text)
                response = await chat.send_message(user_message)
                
                if response and response.strip():
                    return ParaphraseResponse(rewritten_text=response)
                else:
                    raise Exception("Empty response from API")
                    
            except Exception as e:
                if attempt < max_retries - 1:
                    delay = base_delay * (2 ** attempt)
                    logging.warning(f"Attempt {attempt + 1} failed: {str(e)}. Retrying in {delay}s...")
                    await asyncio.sleep(delay)
                else:
                    logging.error(f"All retry attempts failed: {str(e)}")
                    raise
        
        raise HTTPException(status_code=500, detail="Failed to paraphrase text after multiple attempts")
        
    except HTTPException:
        raise
    except Exception as e:
        logging.error(f"Error in paraphrase: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to paraphrase: {str(e)}")

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()