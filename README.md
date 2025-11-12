# OriginCheck - Advanced Plagiarism Detection Suite

A comprehensive plagiarism detection and content originality platform featuring two powerful tools:

1. **Algorithmic Plagiarism Checker** - Mathematical n-gram analysis with Jaccard similarity
2. **AI-Powered Paraphraser** - Intelligent text rewriting using Gemini AI

## 🌟 Features

### Plagiarism Checker
- **3-Word N-Gram Analysis**: Uses trigrams for precise structural comparison
- **Jaccard Similarity Algorithm**: Mathematical formula: J(A, B) = |A ∩ B| / |A ∪ B|
- **Visual Highlighting**: Yellow highlights for Source Text (A) matches, Blue highlights for Comparison Text (B) matches
- **Real-Time Results**: Instant similarity score percentage
- **Clear All Function**: Quick reset for new comparisons

### AI Paraphraser
- **Gemini 2.5 Flash AI**: Latest Google AI model for natural language processing
- **Academic-Grade Rewriting**: Professional copyediting with preserved meaning
- **Exponential Backoff**: Reliable API retry mechanism
- **Structured Output**: Clean, organized rewritten text display

## 🛠 Tech Stack
**Backend**: FastAPI, Emergent Integrations, Gemini AI, MongoDB, Python 3.11
**Frontend**: React 19, Tailwind CSS, shadcn/ui, Axios

## 🚀 Running the Application
```bash
sudo supervisorctl restart all
```

**Access**: https://origincheck-3.preview.emergentagent.com
