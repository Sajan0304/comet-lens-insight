import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  BookOpen,
  Lightbulb,
  CheckCircle,
  AlertCircle,
  ThumbsUp,
  ThumbsDown,
  Sparkles,
  HelpCircle,
  TrendingUp,
  RotateCcw,
  ArrowRight,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";

interface Concept {
  id: string;
  title: string;
  explanation: string;
  keyPoints: string[];
  examples?: string[];
}

interface MCQ {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
}

interface Subtopic {
  title: string;
  description: string;
}

interface StudySession {
  topic: string;
  introduction: string;
  subtopics: (string | Subtopic)[];
  conclusion?: string;
  concepts: Concept[];
  currentConceptIndex: number;
  understandingChecks: MCQ[];
  userAnswers: Record<string, number>;
  feedbackHistory: {
    conceptId: string;
    understood: boolean;
    attempts: number;
  }[];
  reviewData?: {
    summary: string;
    keyPoints: string[];
    mistakes: string[];
  };
}

interface AdaptiveLearningProps {
  topic: string;
  sessionId: string;
  apiKey: string;
  onComplete?: () => void;
}

type Stage = "introduction" | "outline" | "teaching" | "understanding-check" | "review" | "completed";

export const AdaptiveLearning = ({ topic, sessionId, apiKey, onComplete }: AdaptiveLearningProps) => {
  const [stage, setStage] = useState<Stage>("introduction");
  const [session, setSession] = useState<StudySession | null>(null);
  const [currentMCQ, setCurrentMCQ] = useState<MCQ | null>(null);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [mcqFeedback, setMcqFeedback] = useState<"correct" | "incorrect" | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isGeneratingConcept, setIsGeneratingConcept] = useState(false);
  const [conceptUnderstood, setConceptUnderstood] = useState<boolean | null>(null);
  const [confusionCount, setConfusionCount] = useState(0);
  const [alternativeExplanation, setAlternativeExplanation] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    initializeSession();
  }, [topic]);

  const initializeSession = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("adaptive-learning", {
        body: {
          action: "initialize",
          topic,
          perplexityApiKey: import.meta.env.VITE_PERPLEXITY_API_KEY,
          geminiApiKey: apiKey,
        },
      });

      if (error) {
        console.error("Edge Function error:", error);
        // Try to extract more details from the error
        let errorMessage = "Failed to initialize learning session";
        if (error.message) {
          errorMessage = error.message;
        } else if (error.context?.message) {
          errorMessage = error.context.message;
        } else if (typeof error === 'string') {
          errorMessage = error;
        }
        throw new Error(errorMessage);
      }
      
      if (data?.error) {
        console.error("Backend error:", data.error, data.details, data.hint);
        let errorMessage = data.error;
        if (data.details) {
          errorMessage += `: ${data.details}`;
        }
        if (data.hint) {
          errorMessage += ` (${data.hint})`;
        }
        throw new Error(errorMessage);
      }

      // Validate that subtopics are present
      if (!data.subtopics || !Array.isArray(data.subtopics) || data.subtopics.length === 0) {
        console.error("Missing subtopics in response:", data);
        console.error("Full response data:", JSON.stringify(data, null, 2));
        throw new Error("No subtopics generated. The backend may have failed to parse the AI response. Please try again.");
      }

      console.log("Session initialized with subtopics:", data.subtopics.length, "subtopics");

      setSession({
        topic: data.topic,
        introduction: data.introduction,
        subtopics: data.subtopics || [],
        conclusion: data.conclusion,
        concepts: [],
        currentConceptIndex: 0,
        understandingChecks: [],
        userAnswers: {},
        feedbackHistory: [],
      });
      setStage("introduction");
    } catch (error: any) {
      console.error("Error initializing session:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to start learning session",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const showOutline = () => {
    setStage("outline");
  };

  const startLearning = async () => {
    setStage("teaching");
    await loadNextConcept();
  };

  const loadNextConcept = async () => {
    if (!session) return;

    // Check if we have subtopics and if current index is valid
    if (!session.subtopics || session.subtopics.length === 0) {
      toast({
        title: "Error",
        description: "No subtopics available. Please restart the learning session.",
        variant: "destructive",
      });
      return;
    }

    if (session.currentConceptIndex >= session.subtopics.length) {
      toast({
        title: "Completed",
        description: "You've completed all concepts in this topic!",
        variant: "default",
      });
      setStage("completed");
      onComplete?.();
      return;
    }

    setIsGeneratingConcept(true);
    try {
      console.log("Loading concept:", {
        currentConceptIndex: session.currentConceptIndex,
        subtopicsLength: session.subtopics.length,
        subtopics: session.subtopics,
      });

      const currentSubtopicItem = session.subtopics[session.currentConceptIndex];
      
      if (!currentSubtopicItem) {
        throw new Error(`No subtopic found at index ${session.currentConceptIndex}. Available subtopics: ${session.subtopics.length}`);
      }

      const currentSubtopic = typeof currentSubtopicItem === 'string' 
        ? currentSubtopicItem 
        : (currentSubtopicItem?.title || `Subtopic ${session.currentConceptIndex + 1}`);
      
      console.log("Using subtopic:", currentSubtopic);
      
      const { data, error } = await supabase.functions.invoke("adaptive-learning", {
        body: {
          action: "get-concept",
          topic: session.topic,
          subtopic: currentSubtopic,
          conceptIndex: session.currentConceptIndex,
          previousConcepts: session.concepts.map((c) => c.title),
          perplexityApiKey: import.meta.env.VITE_PERPLEXITY_API_KEY,
          geminiApiKey: apiKey,
        },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      const newConcept: Concept = {
        id: `concept-${session.currentConceptIndex}`,
        title: data.title,
        explanation: data.explanation,
        keyPoints: data.keyPoints || [],
        examples: data.examples || [],
      };

      setSession((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          concepts: [...prev.concepts, newConcept],
        };
      });
      setConceptUnderstood(null);
      setConfusionCount(0);
      setAlternativeExplanation(null);
    } catch (error: any) {
      console.error("Error loading concept:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to load concept",
        variant: "destructive",
      });
    } finally {
      setIsGeneratingConcept(false);
    }
  };

  const handleUnderstand = async () => {
    if (!session) return;

    setConceptUnderstood(true);
    setIsLoading(true);

    try {
      const currentConcept = session.concepts[session.currentConceptIndex];
      
      const { data, error } = await supabase.functions.invoke("adaptive-learning", {
        body: {
          action: "generate-mcq",
          concept: currentConcept.explanation,
          conceptTitle: currentConcept.title,
          perplexityApiKey: import.meta.env.VITE_PERPLEXITY_API_KEY,
          geminiApiKey: apiKey,
        },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      // Log received data for debugging
      console.log("Received MCQ data:", data);

      // Validate MCQ data structure
      if (!data || typeof data !== 'object') {
        console.error("Invalid data structure:", data);
        throw new Error("Invalid MCQ data received from server: no data object");
      }

      if (!data.question || typeof data.question !== 'string') {
        console.error("Missing or invalid question:", data.question);
        throw new Error("Invalid MCQ data received from server: missing question");
      }

      if (!Array.isArray(data.options)) {
        console.error("Invalid options format:", data.options);
        throw new Error("Invalid MCQ data received from server: options is not an array");
      }

      if (data.options.length !== 4) {
        console.error("Invalid options length:", data.options.length, data.options);
        throw new Error(`Invalid MCQ data received from server: expected 4 options, got ${data.options.length}`);
      }

      // Ensure correctAnswer is a valid number
      const correctAnswer = parseInt(data.correctAnswer);
      if (isNaN(correctAnswer) || correctAnswer < 0 || correctAnswer > 3) {
        console.error("Invalid correctAnswer:", data.correctAnswer);
        throw new Error(`Invalid correct answer index: ${data.correctAnswer}`);
      }

      const mcq: MCQ = {
        id: `mcq-${session.currentConceptIndex}`,
        question: data.question,
        options: data.options,
        correctAnswer: correctAnswer,
        explanation: data.explanation || "This is the correct answer based on the concept.",
      };

      setCurrentMCQ(mcq);
      setSession((prev) => {
        if (!prev) return prev;
        const currentConcept = prev.concepts[prev.currentConceptIndex];
        return {
          ...prev,
          understandingChecks: [...prev.understandingChecks, mcq],
          feedbackHistory: [
            ...prev.feedbackHistory,
            {
              conceptId: currentConcept.id,
              understood: true,
              attempts: 1,
            },
          ],
        };
      });
      setStage("understanding-check");
    } catch (error: any) {
      console.error("Error generating MCQ:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to generate quiz",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfused = async () => {
    if (!session) return;

    setConceptUnderstood(false);
    setConfusionCount((prev) => prev + 1);

    try {
      const currentConcept = session.concepts[session.currentConceptIndex];

      const { data, error } = await supabase.functions.invoke("adaptive-learning", {
        body: {
          action: "alternative-explanation",
          concept: currentConcept.explanation,
          conceptTitle: currentConcept.title,
          confusionCount: confusionCount + 1,
          apiKey,
        },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      setAlternativeExplanation(data.explanation);
    } catch (error: any) {
      console.error("Error generating alternative explanation:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to get alternative explanation",
        variant: "destructive",
      });
    }
  };

  const handleGotItNow = () => {
    setConceptUnderstood(true);
    handleUnderstand();
  };

  const handleStillConfused = () => {
    handleConfused();
  };

  const handleMCQSubmit = () => {
    if (selectedAnswer === null || !currentMCQ) return;

    const isCorrect = selectedAnswer === currentMCQ.correctAnswer;
    setMcqFeedback(isCorrect ? "correct" : "incorrect");

    if (session) {
      setSession((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          userAnswers: {
            ...prev.userAnswers,
            [currentMCQ.id]: selectedAnswer,
          },
          feedbackHistory: prev.feedbackHistory.map((f) => {
            const currentConcept = prev.concepts[prev.currentConceptIndex];
            if (f.conceptId === currentConcept.id) {
              return {
                ...f,
                understood: isCorrect,
                attempts: f.attempts + 1,
              };
            }
            return f;
          }),
        };
      });
    }
  };

  const handleReviewConcept = () => {
    if (!session) return;

    // Reset MCQ state
    setCurrentMCQ(null);
    setSelectedAnswer(null);
    setMcqFeedback(null);
    setConceptUnderstood(null);
    setAlternativeExplanation(null);
    setConfusionCount(0);

    // Go back to teaching stage to review the concept
    setStage("teaching");
  };

  const handleNextConcept = async () => {
    if (!session) return;

    const nextIndex = session.currentConceptIndex + 1;
    
    // Check if we should show review (every 3 concepts)
    if (nextIndex > 0 && nextIndex % 3 === 0) {
      await generateReview();
    } else {
      setSession((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          currentConceptIndex: nextIndex,
        };
      });
      setCurrentMCQ(null);
      setSelectedAnswer(null);
      setMcqFeedback(null);
      await loadNextConcept();
    }
  };

  const generateReview = async () => {
    if (!session) return;

    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("adaptive-learning", {
        body: {
          action: "generate-review",
          concepts: session.concepts.slice(-3).map((c) => ({
            title: c.title,
            explanation: c.explanation,
          })),
          mistakes: session.feedbackHistory
            .filter((f) => !f.understood)
            .map((f) => session.concepts.find((c) => c.id === f.conceptId)?.title || ""),
          apiKey,
        },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      setSession((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          reviewData: {
            summary: data.summary,
            keyPoints: data.keyPoints || [],
            mistakes: data.mistakes || [],
          },
        };
      });
      setStage("review");
    } catch (error: any) {
      console.error("Error generating review:", error);
      // Continue to next concept even if review fails
      handleNextConcept();
    } finally {
      setIsLoading(false);
    }
  };

  const handleContinueAfterReview = async () => {
    if (!session) return;

    const nextIndex = session.currentConceptIndex + 1;
    
    // Check if we've completed all concepts
    const totalSubtopics = session.subtopics?.length || 5;
    if (nextIndex >= totalSubtopics) {
      setStage("completed");
      onComplete?.();
    } else {
      setSession((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          currentConceptIndex: nextIndex,
          reviewData: undefined,
        };
      });
      setStage("teaching");
      await loadNextConcept();
    }
  };

  const currentConcept = session?.concepts[session.currentConceptIndex];
  const totalConcepts = session?.subtopics?.length || 6;
  const progress = session
    ? ((session.currentConceptIndex + 1) / totalConcepts) * 100
    : 0;

  if (isLoading && !session) {
    return (
      <Card className="p-8">
        <div className="flex flex-col items-center justify-center gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-muted-foreground">Initializing your learning session...</p>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Progress Bar */}
      {session && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium">Learning Progress</span>
            <span className="text-muted-foreground">
              Concept {session.currentConceptIndex + 1} of {totalConcepts}
            </span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>
      )}

      {/* Introduction Stage */}
      {stage === "introduction" && session && (
        <Card className="p-8 text-center">
          <div className="flex flex-col items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
              <BookOpen className="w-8 h-8 text-primary" />
            </div>
            <h2 className="text-2xl font-semibold">Let's learn about {session.topic}</h2>
            <div className="prose prose-sm max-w-none dark:prose-invert text-left max-w-2xl">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {session.introduction}
              </ReactMarkdown>
            </div>
            <Button onClick={showOutline} size="lg" className="mt-4">
              <Sparkles className="w-4 h-4 mr-2" />
              View Course Outline
            </Button>
          </div>
        </Card>
      )}

      {/* Outline Stage */}
      {stage === "outline" && session && (
        <Card className="p-6">
          <div className="space-y-6">
            <div className="flex items-center gap-2 mb-4">
              <BookOpen className="w-5 h-5 text-primary" />
              <h2 className="text-2xl font-semibold">Course Outline: {session.topic}</h2>
            </div>

            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Course Structure:</h3>
              
              {/* Introduction Section */}
              <Card className="p-4 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950/20 dark:to-purple-950/20 border-blue-200 dark:border-blue-800">
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center text-sm font-semibold text-blue-600 dark:text-blue-400">
                    📚
                  </div>
                  <div className="flex-1">
                    <h4 className="font-semibold text-blue-900 dark:text-blue-100 mb-1">Introduction</h4>
                    <p className="text-sm text-blue-800 dark:text-blue-200">{session.introduction}</p>
                  </div>
                </div>
              </Card>

              {/* Subtopics Section */}
              <div className="space-y-2">
                <h4 className="text-md font-semibold text-muted-foreground">What You'll Learn:</h4>
                <div className="space-y-3">
                  {session.subtopics.map((subtopicItem, index) => {
                    const subtopic = typeof subtopicItem === 'string' 
                      ? { title: subtopicItem, description: `Learn about ${subtopicItem}` }
                      : subtopicItem;
                    
                    return (
                      <Card key={index} className="p-4 border-l-4 border-l-primary hover:shadow-md transition-shadow">
                        <div className="flex items-start gap-3">
                          <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-semibold text-primary">
                            {index + 1}
                          </div>
                          <div className="flex-1">
                            <h5 className="font-semibold mb-1">{subtopic.title}</h5>
                            <p className="text-sm text-muted-foreground">{subtopic.description}</p>
                          </div>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              </div>

              {/* Conclusion Section */}
              {session.conclusion && (
                <Card className="p-4 bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-950/20 dark:to-emerald-950/20 border-green-200 dark:border-green-800">
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-green-500/20 flex items-center justify-center text-sm font-semibold text-green-600 dark:text-green-400">
                      ✓
                    </div>
                    <div className="flex-1">
                      <h4 className="font-semibold text-green-900 dark:text-green-100 mb-1">Conclusion</h4>
                      <p className="text-sm text-green-800 dark:text-green-200">{session.conclusion}</p>
                    </div>
                  </div>
                </Card>
              )}
            </div>

            <div className="flex gap-3 pt-4">
              <Button onClick={() => setStage("introduction")} variant="outline" className="flex-1">
                Back
              </Button>
              <Button onClick={startLearning} className="flex-1" size="lg">
                Start Learning
                <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Teaching Stage */}
      {stage === "teaching" && (
        <Card className="p-6">
          {isGeneratingConcept ? (
            <div className="flex flex-col items-center justify-center gap-4 py-8">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
              <p className="text-muted-foreground">Loading concept...</p>
            </div>
          ) : currentConcept ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Lightbulb className="w-5 h-5 text-primary" />
                <h3 className="text-xl font-semibold">{currentConcept.title}</h3>
              </div>

            <div className="prose prose-sm max-w-none dark:prose-invert">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {alternativeExplanation || currentConcept.explanation}
              </ReactMarkdown>
            </div>

            {currentConcept.keyPoints && currentConcept.keyPoints.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-semibold text-sm">Key Points:</h4>
                <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
                  {currentConcept.keyPoints.map((point, idx) => (
                    <li key={idx}>{point}</li>
                  ))}
                </ul>
              </div>
            )}

            {currentConcept.examples && currentConcept.examples.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-semibold text-sm">Examples:</h4>
                <div className="space-y-2">
                  {currentConcept.examples.map((example, idx) => (
                    <Card key={idx} className="p-3 bg-muted/50">
                      <p className="text-sm">{example}</p>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* Understanding Buttons */}
            {conceptUnderstood === null && (
              <div className="flex gap-3 pt-4">
                <Button
                  onClick={handleUnderstand}
                  variant="default"
                  className="flex-1"
                  disabled={isGeneratingConcept}
                >
                  <ThumbsUp className="w-4 h-4 mr-2" />
                  I Understand 👍
                </Button>
                <Button
                  onClick={handleConfused}
                  variant="outline"
                  className="flex-1"
                  disabled={isGeneratingConcept}
                >
                  <ThumbsDown className="w-4 h-4 mr-2" />
                  I'm Confused 🤔
                </Button>
              </div>
            )}

            {/* Alternative Explanation */}
            {alternativeExplanation && conceptUnderstood === false && (
              <Card className="p-4 bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800">
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-blue-600" />
                    <span className="font-semibold text-sm">Alternative Explanation:</span>
                  </div>
                  <div className="prose prose-sm max-w-none dark:prose-invert">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {alternativeExplanation}
                    </ReactMarkdown>
                  </div>
                  <div className="flex gap-3 pt-2">
                    <Button
                      onClick={handleGotItNow}
                      variant="default"
                      size="sm"
                      className="flex-1"
                    >
                      <CheckCircle className="w-4 h-4 mr-2" />
                      Got it now? ✅
                    </Button>
                    <Button
                      onClick={handleStillConfused}
                      variant="outline"
                      size="sm"
                      className="flex-1"
                    >
                      <RotateCcw className="w-4 h-4 mr-2" />
                      Still not clear ❌
                    </Button>
                  </div>
                </div>
              </Card>
            )}
            </div>
          ) : null}
        </Card>
      )}

      {/* Understanding Check Stage */}
      {stage === "understanding-check" && currentMCQ && (
        <Card className="p-6">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-primary" />
              <h3 className="text-lg font-semibold">Understanding Check</h3>
            </div>

            <p className="font-medium">{currentMCQ.question}</p>

            <RadioGroup
              value={selectedAnswer?.toString()}
              onValueChange={(value) => setSelectedAnswer(parseInt(value))}
              disabled={mcqFeedback !== null}
            >
              <div className="space-y-3">
                {currentMCQ.options && currentMCQ.options.map((option, idx) => (
                  <div
                    key={idx}
                    className={cn(
                      "flex items-center space-x-2 p-3 rounded-lg border",
                      selectedAnswer === idx && "bg-primary/5 border-primary",
                      mcqFeedback === "correct" &&
                        idx === currentMCQ.correctAnswer &&
                        "bg-green-50 dark:bg-green-950/20 border-green-500",
                      mcqFeedback === "incorrect" &&
                        idx === selectedAnswer &&
                        idx !== currentMCQ.correctAnswer &&
                        "bg-red-50 dark:bg-red-950/20 border-red-500"
                    )}
                  >
                    <RadioGroupItem value={idx.toString()} id={`option-${idx}`} />
                    <Label htmlFor={`option-${idx}`} className="flex-1 cursor-pointer">
                      {option}
                    </Label>
                    {mcqFeedback === "correct" && idx === currentMCQ.correctAnswer && (
                      <CheckCircle className="w-4 h-4 text-green-600" />
                    )}
                    {mcqFeedback === "incorrect" &&
                      idx === selectedAnswer &&
                      idx !== currentMCQ.correctAnswer && (
                        <AlertCircle className="w-4 h-4 text-red-600" />
                      )}
                  </div>
                ))}
              </div>
            </RadioGroup>

            {mcqFeedback && (
              <Card
                className={cn(
                  "p-4",
                  mcqFeedback === "correct"
                    ? "bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-800"
                    : "bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-800"
                )}
              >
                <div className="flex items-start gap-2">
                  {mcqFeedback === "correct" ? (
                    <CheckCircle className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                  )}
                  <div>
                    <p className="font-semibold text-sm mb-1">
                      {mcqFeedback === "correct" ? "Correct 🎯" : "Not quite right 🔁"}
                    </p>
                    <p className="text-sm">{currentMCQ.explanation}</p>
                    {mcqFeedback === "incorrect" && (
                      <p className="text-sm mt-2 text-muted-foreground">
                        Review the concept below and try again!
                      </p>
                    )}
                  </div>
                </div>
              </Card>
            )}

            <div className="flex gap-3">
              {!mcqFeedback && (
                <Button onClick={handleMCQSubmit} className="flex-1" disabled={selectedAnswer === null}>
                  Submit
                </Button>
              )}
              {mcqFeedback === "correct" && (
                <Button onClick={handleNextConcept} className="flex-1">
                  Next Concept
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              )}
              {mcqFeedback === "incorrect" && (
                <Button onClick={handleReviewConcept} className="flex-1" variant="outline">
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Review Concept
                </Button>
              )}
            </div>
          </div>
        </Card>
      )}

      {/* Review Stage */}
      {stage === "review" && session?.reviewData && (
        <Card className="p-6">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              <h3 className="text-xl font-semibold">Review Summary</h3>
            </div>

            <div className="prose prose-sm max-w-none dark:prose-invert">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {session.reviewData.summary}
              </ReactMarkdown>
            </div>

            {session.reviewData.keyPoints && session.reviewData.keyPoints.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-semibold">Key Points Covered:</h4>
                <div className="flex flex-wrap gap-2">
                  {session.reviewData.keyPoints.map((point, idx) => (
                    <Badge key={idx} variant="secondary">
                      {point}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {session.reviewData.mistakes && session.reviewData.mistakes.length > 0 && (
              <Card className="p-4 bg-yellow-50 dark:bg-yellow-950/20 border-yellow-200 dark:border-yellow-800">
                <h4 className="font-semibold text-sm mb-2">Areas to Review:</h4>
                <ul className="list-disc list-inside space-y-1 text-sm">
                  {session.reviewData.mistakes.map((mistake, idx) => (
                    <li key={idx}>{mistake}</li>
                  ))}
                </ul>
              </Card>
            )}

            <Button onClick={handleContinueAfterReview} className="w-full" size="lg">
              Ready for Next Topic
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        </Card>
      )}

      {/* Completed Stage */}
      {stage === "completed" && (
        <Card className="p-8 text-center">
          <div className="flex flex-col items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-green-500/20 to-green-500/5 flex items-center justify-center">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
            <h2 className="text-2xl font-semibold">Congratulations! 🎉</h2>
            <p className="text-muted-foreground max-w-md">
              You've completed learning about {session?.topic}. Great job on your progress!
            </p>
          </div>
        </Card>
      )}
    </div>
  );
};

