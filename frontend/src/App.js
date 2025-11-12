import { useState } from 'react';
import '@/App.css';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, CheckCircle2, XCircle, FileSearch, Wand2 } from 'lucide-react';
import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function App() {
  // Plagiarism Checker State
  const [sourceText, setSourceText] = useState('');
  const [comparisonText, setComparisonText] = useState('');
  const [similarityScore, setSimilarityScore] = useState(null);
  const [sourceMatches, setSourceMatches] = useState([]);
  const [comparisonMatches, setComparisonMatches] = useState([]);
  const [checkingPlagiarism, setCheckingPlagiarism] = useState(false);
  const [plagiarismError, setPlagiarismError] = useState('');

  // Paraphraser State
  const [originalText, setOriginalText] = useState('');
  const [rewrittenText, setRewrittenText] = useState('');
  const [paraphrasing, setParaphrasing] = useState(false);
  const [paraphraseError, setParaphraseError] = useState('');
  const [paraphraseSuccess, setParaphraseSuccess] = useState(false);

  // Plagiarism Checker Functions
  const handleCheckSimilarity = async () => {
    if (!sourceText.trim() || !comparisonText.trim()) {
      setPlagiarismError('Please provide both texts to compare');
      return;
    }

    setCheckingPlagiarism(true);
    setPlagiarismError('');
    setSimilarityScore(null);
    setSourceMatches([]);
    setComparisonMatches([]);

    try {
      const response = await axios.post(`${API}/check-plagiarism`, {
        source_text: sourceText,
        comparison_text: comparisonText
      });

      setSimilarityScore(response.data.similarity_score);
      setSourceMatches(response.data.source_matches);
      setComparisonMatches(response.data.comparison_matches);
    } catch (error) {
      setPlagiarismError(error.response?.data?.detail || 'Failed to check plagiarism. Please try again.');
    } finally {
      setCheckingPlagiarism(false);
    }
  };

  const handleClearAll = () => {
    setSourceText('');
    setComparisonText('');
    setSimilarityScore(null);
    setSourceMatches([]);
    setComparisonMatches([]);
    setPlagiarismError('');
  };

  const renderHighlightedText = (text, matches, color) => {
    if (!matches || matches.length === 0) {
      return text;
    }

    const parts = [];
    let lastIndex = 0;

    // Sort matches by start position
    const sortedMatches = [...matches].sort((a, b) => a.start - b.start);

    sortedMatches.forEach((match, idx) => {
      // Add text before match
      if (match.start > lastIndex) {
        parts.push(
          <span key={`text-${idx}`}>{text.substring(lastIndex, match.start)}</span>
        );
      }

      // Add highlighted match
      parts.push(
        <span
          key={`match-${idx}`}
          className={color === 'yellow' ? 'bg-yellow-300 text-black' : 'bg-blue-300 text-black'}
        >
          {text.substring(match.start, match.end)}
        </span>
      );

      lastIndex = match.end;
    });

    // Add remaining text
    if (lastIndex < text.length) {
      parts.push(
        <span key="text-end">{text.substring(lastIndex)}</span>
      );
    }

    return parts;
  };

  // Paraphraser Functions
  const handleRewriteText = async () => {
    if (!originalText.trim()) {
      setParaphraseError('Please provide text to paraphrase');
      return;
    }

    setParaphrasing(true);
    setParaphraseError('');
    setRewrittenText('');
    setParaphraseSuccess(false);

    try {
      const response = await axios.post(`${API}/paraphrase`, {
        original_text: originalText
      });

      setRewrittenText(response.data.rewritten_text);
      setParaphraseSuccess(true);
    } catch (error) {
      setParaphraseError(error.response?.data?.detail || 'Failed to rewrite text. Please try again.');
    } finally {
      setParaphrasing(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 py-8 px-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-2">OriginCheck</h1>
          <p className="text-slate-600">Advanced Plagiarism Detection & AI-Powered Paraphrasing</p>
        </div>

        {/* Main Content */}
        <Tabs defaultValue="checker" className="w-full">
          <TabsList className="grid w-full max-w-md mx-auto grid-cols-2 mb-8">
            <TabsTrigger value="checker" data-testid="checker-tab">
              <FileSearch className="w-4 h-4 mr-2" />
              Plagiarism Checker
            </TabsTrigger>
            <TabsTrigger value="paraphraser" data-testid="paraphraser-tab">
              <Wand2 className="w-4 h-4 mr-2" />
              AI Paraphraser
            </TabsTrigger>
          </TabsList>

          {/* Plagiarism Checker Tab */}
          <TabsContent value="checker" data-testid="checker-content">
            <Card>
              <CardHeader>
                <CardTitle>Algorithmic Plagiarism Checker</CardTitle>
                <CardDescription>
                  Compare two texts using advanced n-gram analysis and Jaccard similarity algorithm
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Source Text */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Source Text (A)
                  </label>
                  <div className="border-2 border-slate-300 rounded-lg p-4 bg-white min-h-[200px] max-h-[300px] overflow-y-auto">
                    {similarityScore !== null && sourceMatches.length > 0 ? (
                      <div className="whitespace-pre-wrap text-sm leading-relaxed" data-testid="source-text-highlighted">
                        {renderHighlightedText(sourceText, sourceMatches, 'yellow')}
                      </div>
                    ) : (
                      <Textarea
                        data-testid="source-text-input"
                        placeholder="Paste your source text here..."
                        value={sourceText}
                        onChange={(e) => setSourceText(e.target.value)}
                        className="min-h-[180px] border-0 resize-none focus-visible:ring-0 focus-visible:ring-offset-0"
                      />
                    )}
                  </div>
                </div>

                {/* Comparison Text */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Comparison Text (B)
                  </label>
                  <div className="border-2 border-slate-300 rounded-lg p-4 bg-white min-h-[200px] max-h-[300px] overflow-y-auto">
                    {similarityScore !== null && comparisonMatches.length > 0 ? (
                      <div className="whitespace-pre-wrap text-sm leading-relaxed" data-testid="comparison-text-highlighted">
                        {renderHighlightedText(comparisonText, comparisonMatches, 'blue')}
                      </div>
                    ) : (
                      <Textarea
                        data-testid="comparison-text-input"
                        placeholder="Paste your comparison text here..."
                        value={comparisonText}
                        onChange={(e) => setComparisonText(e.target.value)}
                        className="min-h-[180px] border-0 resize-none focus-visible:ring-0 focus-visible:ring-offset-0"
                      />
                    )}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-4">
                  <Button
                    data-testid="check-similarity-button"
                    onClick={handleCheckSimilarity}
                    disabled={checkingPlagiarism}
                    className="flex-1"
                  >
                    {checkingPlagiarism ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Analyzing...
                      </>
                    ) : (
                      'Check Similarity'
                    )}
                  </Button>
                  <Button
                    data-testid="clear-all-button"
                    onClick={handleClearAll}
                    variant="outline"
                  >
                    Clear All
                  </Button>
                </div>

                {/* Similarity Score Display */}
                {similarityScore !== null && (
                  <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-200">
                    <CardContent className="pt-6">
                      <div className="text-center">
                        <p className="text-sm text-slate-600 mb-2">Similarity Score</p>
                        <p className="text-5xl font-bold text-blue-600" data-testid="similarity-score">
                          {similarityScore}%
                        </p>
                        <div className="mt-4 flex items-center justify-center gap-6 text-sm">
                          <div className="flex items-center gap-2">
                            <div className="w-4 h-4 bg-yellow-300 border border-yellow-400 rounded"></div>
                            <span>Source matches</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="w-4 h-4 bg-blue-300 border border-blue-400 rounded"></div>
                            <span>Comparison matches</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Error Alert */}
                {plagiarismError && (
                  <Alert variant="destructive" data-testid="plagiarism-error">
                    <XCircle className="h-4 w-4" />
                    <AlertDescription>{plagiarismError}</AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* AI Paraphraser Tab */}
          <TabsContent value="paraphraser" data-testid="paraphraser-content">
            <Card>
              <CardHeader>
                <CardTitle>AI-Powered Plagiarism Remover</CardTitle>
                <CardDescription>
                  Transform your text with advanced AI to create original, plagiarism-free content
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Original Text Input */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Original Text to Paraphrase
                  </label>
                  <Textarea
                    data-testid="original-text-input"
                    placeholder="Paste your text here to be rewritten..."
                    value={originalText}
                    onChange={(e) => setOriginalText(e.target.value)}
                    className="min-h-[250px] border-2 border-slate-300"
                  />
                </div>

                {/* Rewrite Button */}
                <Button
                  data-testid="rewrite-button"
                  onClick={handleRewriteText}
                  disabled={paraphrasing}
                  className="w-full"
                >
                  {paraphrasing ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Rewriting...
                    </>
                  ) : (
                    <>
                      <Wand2 className="w-4 h-4 mr-2" />
                      AI Rewrite Text
                    </>
                  )}
                </Button>

                {/* Rewritten Text Output */}
                {rewrittenText && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Rewritten Text
                    </label>
                    <div className="border-2 border-green-300 rounded-lg p-4 bg-green-50 min-h-[250px]">
                      <p className="whitespace-pre-wrap text-sm leading-relaxed" data-testid="rewritten-text-output">
                        {rewrittenText}
                      </p>
                    </div>
                  </div>
                )}

                {/* Success Alert */}
                {paraphraseSuccess && (
                  <Alert className="bg-green-50 border-green-200" data-testid="paraphrase-success">
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                    <AlertDescription className="text-green-800">
                      Text successfully rewritten! Your content is now original and plagiarism-free.
                    </AlertDescription>
                  </Alert>
                )}

                {/* Error Alert */}
                {paraphraseError && (
                  <Alert variant="destructive" data-testid="paraphrase-error">
                    <XCircle className="h-4 w-4" />
                    <AlertDescription>{paraphraseError}</AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Footer */}
        <div className="text-center mt-8 text-sm text-slate-500">
          <p>Powered by Advanced N-Gram Analysis & Gemini AI</p>
        </div>
      </div>
    </div>
  );
}

export default App;