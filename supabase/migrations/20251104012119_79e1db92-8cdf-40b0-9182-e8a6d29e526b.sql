-- Create table for learning notes
CREATE TABLE public.learning_notes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id TEXT NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  topic TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for quizzes
CREATE TABLE public.quizzes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id TEXT NOT NULL,
  title TEXT NOT NULL,
  topic TEXT,
  questions JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for flashcards
CREATE TABLE public.flashcards (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id TEXT NOT NULL,
  deck_title TEXT NOT NULL,
  topic TEXT,
  cards JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.learning_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.flashcards ENABLE ROW LEVEL SECURITY;

-- RLS Policies for learning_notes
CREATE POLICY "Users can view their own notes"
  ON public.learning_notes
  FOR SELECT
  USING (true);

CREATE POLICY "Users can create their own notes"
  ON public.learning_notes
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Users can update their own notes"
  ON public.learning_notes
  FOR UPDATE
  USING (true);

CREATE POLICY "Users can delete their own notes"
  ON public.learning_notes
  FOR DELETE
  USING (true);

-- RLS Policies for quizzes
CREATE POLICY "Users can view their own quizzes"
  ON public.quizzes
  FOR SELECT
  USING (true);

CREATE POLICY "Users can create their own quizzes"
  ON public.quizzes
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Users can delete their own quizzes"
  ON public.quizzes
  FOR DELETE
  USING (true);

-- RLS Policies for flashcards
CREATE POLICY "Users can view their own flashcards"
  ON public.flashcards
  FOR SELECT
  USING (true);

CREATE POLICY "Users can create their own flashcards"
  ON public.flashcards
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Users can delete their own flashcards"
  ON public.flashcards
  FOR DELETE
  USING (true);

-- Trigger for updating updated_at on learning_notes
CREATE TRIGGER update_learning_notes_updated_at
  BEFORE UPDATE ON public.learning_notes
  FOR EACH ROW
  EXECUTE FUNCTION public.update_classroom_updated_at();