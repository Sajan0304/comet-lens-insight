# StockSense.AI - Project Summary

## Inspiration

Stock market education has traditionally been intimidating and inaccessible for beginners. Many students and aspiring investors struggle to understand complex financial concepts, lack access to real-time market data, and find it difficult to learn at their own pace. We were inspired to create **StockSense.AI** to democratize stock market education by combining AI-powered learning, real-time data, adaptive learning paths, and interactive tools to create an educational platform that feels like having a personal finance tutor available 24/7.

## What it does

**StockSense.AI** is an agentic AI workspace that transforms stock market learning into an interactive, personalized experience. The platform offers:

- **Interactive Chat Assistant** with 4 specialized modes: Research & News (real-time with citations), AI Stock Analysis (educational explanations), Stock Data & Charts (live data with explanations), and Study Mode (step-by-step adaptive learning)

- **Real-Time Stock Analysis**: Live stock prices, key metrics, interactive charts, side-by-side comparisons with AI insights, and educational explanations for every metric

- **Adaptive Learning System**: Personalized learning paths, step-by-step concept breakdowns, understanding checks with MCQs, alternative explanations when confused, and periodic review sessions

- **Learning Tools**: Auto-generated quizzes from conversations, flashcard decks for memorization, learning notes, and progress tracking

- **Research & Citations**: Real-time market news, citations from Investopedia/NSE/Yahoo Finance, related questions, and YouTube video recommendations

- **Dashboard & Analytics**: View all conversations, track statistics, access saved quizzes/flashcards/notes, and review learning history

## How we built it

### Frontend
- **React 18 + TypeScript** for type-safe, component-based UI
- **Vite** for fast development
- **Tailwind CSS + shadcn/ui** for modern UI components
- **Recharts** for data visualization
- **React Router** for navigation

### Backend
- **Supabase Edge Functions** (Deno) for serverless API endpoints
- **PostgreSQL** database for storing queries, quizzes, flashcards, and notes
- **7 Edge Functions**: comet-search, market-analysis, finance-data, compare-stocks, adaptive-learning, generate-quiz, generate-flashcards

### AI Integration
- **Dual API Strategy**: 
  - **Perplexity AI** for real-time research, market data, and citations
  - **Google Gemini AI** for educational formatting, explanations, and content generation
- **Model Fallback System**: Automatic fallback across multiple Gemini model variants for resilience

### Key Features
- Session-based privacy (no authentication required)
- Client-side API key passing for flexibility
- Real-time data with educational context
- Markdown rendering for AI responses
- Mobile-responsive design

## Challenges we ran into

1. **API Model Compatibility**: The `google/gemini-2.5-flash` model wasn't recognized. **Solution**: Implemented fallback system trying multiple model variants.

2. **Error Handling**: Generic 500 errors provided no useful feedback. **Solution**: Created comprehensive error handling with detailed messages, hints, and status codes.

3. **Combining Multiple AI APIs**: Integrating Perplexity (research) and Gemini (formatting) effectively. **Solution**: Two-stage pipeline - Perplexity for research → Gemini for educational formatting.

4. **Adaptive Learning Complexity**: Creating a system that adapts to student understanding. **Solution**: Multi-stage system with confusion detection, alternative explanations, and understanding checks.

5. **JSON Parsing**: AI models return JSON in various formats. **Solution**: Robust parsing handling markdown code blocks, plain JSON, and other formats.

6. **Real-Time Data Integration**: Combining live stock data with educational explanations. **Solution**: Fetch data first, then generate contextual explanations using AI.

## Accomplishments that we're proud of

✅ **Comprehensive Learning System**: Complete adaptive learning platform with understanding checks, alternative explanations, and review sessions

✅ **Dual AI Integration**: Successfully combined Perplexity AI (real-time research) and Gemini AI (educational formatting) leveraging each API's strengths

✅ **Resilient Architecture**: Model fallback system, comprehensive error handling, and robust JSON parsing

✅ **User Experience**: Intuitive interface with 4 specialized modes, real-time data with context, auto-generated learning materials

✅ **Privacy-First Design**: Session-based system respecting user privacy without requiring authentication

✅ **Educational Focus**: Every feature designed for learning with citations, beginner-friendly explanations, and visual aids

✅ **Full-Stack Implementation**: Complete React frontend, Supabase backend, database schema, and real-time integrations

## What we learned

**Technical**: API integration best practices, AI model management, educational UX design, combining real-time data with AI, TypeScript/React patterns

**Product**: Students want real data not just theory, interactive learning beats passive reading, personalized paths improve engagement, multiple learning modes cater to different learners, privacy matters

**Architecture**: Fallback systems are essential, detailed error messages improve UX, different AI models excel at different tasks, context matters for educational explanations

## What's next for StockSense.AI

**Short-Term**: Enhanced visualizations, spaced repetition for flashcards, learning streaks, expanded data sources (crypto, international markets)

**Medium-Term**: Personalized learning paths with AI-generated curriculum, social learning features, native mobile apps

**Long-Term**: AI trading simulator with virtual portfolio, certification program with industry credentials, enterprise features for teams, advanced AI (voice, image analysis), global expansion with multi-language support

---

**StockSense.AI** represents our vision of making stock market education accessible, interactive, and effective through the power of AI.

