import { Button } from "@/components/ui/button";
import { ArrowRight, Shield, Sparkles, TrendingUp, Database, Users } from "lucide-react";
import heroBackground from "@/assets/hero-background.jpg";
import { useStats } from "@/hooks/use-stats";
import { useNavigate } from "react-router-dom";

const Hero = () => {
  const { stats, isLoading } = useStats();
  const navigate = useNavigate();

  const formatNumber = (num: number) => {
    if (num >= 1000) {
      return `${(num / 1000).toFixed(1)}K+`;
    }
    return num.toString();
  };

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Background with gradient overlay */}
      <div className="absolute inset-0 z-0">
        <img 
          src={heroBackground} 
          alt="Global market data visualization" 
          className="w-full h-full object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-[var(--gradient-primary)]" />
        <div className="absolute inset-0 bg-[var(--gradient-glow)]" />
      </div>

      {/* Content */}
      <div className="relative z-10 container mx-auto px-6 py-20 text-center">
        <div className="max-w-4xl mx-auto space-y-8 animate-fade-in">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-card/50 backdrop-blur-sm border border-primary/20">
            <Sparkles className="w-4 h-4 text-primary" />
            <span className="text-sm font-medium">AI Stock Learning Assistant</span>
          </div>

          {/* Main heading */}
          <h1 className="text-5xl md:text-7xl font-bold leading-tight">
            Learn, Analyze, and
            <span className="block bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              Invest Smarter
            </span>
            with AI
          </h1>

          {/* Description */}
          <p className="text-xl md:text-2xl text-muted-foreground max-w-3xl mx-auto">
            An agentic AI workspace that helps students learn and explore the stock market interactively. Get AI-powered explanations, real-time data, quizzes, and flashcards to master stock analysis.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-4">
            <Button 
              size="lg"
              onClick={() => navigate('/chat')}
              className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-[var(--shadow-glow)] transition-all hover:scale-105"
            >
              Get Started
              <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
            <Button 
              size="lg" 
              variant="outline"
              onClick={() => navigate('/chat')}
              className="border-primary/30 hover:bg-primary/10"
            >
              <Sparkles className="mr-2 w-5 h-5" />
              Start Chatting
            </Button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-8 max-w-2xl mx-auto pt-12">
            <div className="space-y-2">
              {isLoading ? (
                <div className="text-3xl md:text-4xl font-bold text-primary animate-pulse">---</div>
              ) : (
                <>
                  <div className="text-3xl md:text-4xl font-bold text-primary flex items-center justify-center gap-2">
                    <Database className="w-5 h-5" />
                    {formatNumber(stats.totalQueries)}
                  </div>
                  <div className="text-sm text-muted-foreground">Total Queries</div>
                </>
              )}
            </div>
            <div className="space-y-2">
              {isLoading ? (
                <div className="text-3xl md:text-4xl font-bold text-primary animate-pulse">---</div>
              ) : (
                <>
                  <div className="text-3xl md:text-4xl font-bold text-primary flex items-center justify-center gap-2">
                    <Users className="w-5 h-5" />
                    {formatNumber(stats.uniqueSessions)}
                  </div>
                  <div className="text-sm text-muted-foreground">Active Users</div>
                </>
              )}
            </div>
            <div className="space-y-2">
              {isLoading ? (
                <div className="text-3xl md:text-4xl font-bold text-primary animate-pulse">---</div>
              ) : (
                <>
                  <div className="text-3xl md:text-4xl font-bold text-primary flex items-center justify-center gap-2">
                    <TrendingUp className="w-5 h-5" />
                    {formatNumber(stats.queriesToday)}
                  </div>
                  <div className="text-sm text-muted-foreground">Today's Queries</div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Decorative elements */}
      <div className="absolute bottom-0 left-0 w-full h-32 bg-gradient-to-t from-background to-transparent z-10" />
    </section>
  );
};

export default Hero;
