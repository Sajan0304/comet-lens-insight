import { Button } from "@/components/ui/button";
import { ArrowRight, Shield } from "lucide-react";
import { useStats } from "@/hooks/use-stats";
import { useNavigate } from "react-router-dom";

const CTA = () => {
  const { stats, isLoading } = useStats();
  const navigate = useNavigate();

  const formatNumber = (num: number) => {
    if (num >= 1000) {
      return `${(num / 1000).toFixed(1)}K+`;
    }
    return num.toString();
  };

  return (
    <section className="py-24 relative overflow-hidden">
      {/* Background effects */}
      <div className="absolute inset-0 bg-[var(--gradient-primary)]" />
      <div className="absolute inset-0 bg-[var(--gradient-glow)]" />
      
      <div className="container mx-auto px-6 relative z-10">
        <div className="max-w-4xl mx-auto text-center space-y-8">
          {/* Main content */}
          <div className="space-y-6">
            <h2 className="text-4xl md:text-6xl font-bold leading-tight">
              Ready to Transform Your
              <span className="block bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                Research Workflow?
              </span>
            </h2>
            <p className="text-xl md:text-2xl text-muted-foreground max-w-2xl mx-auto">
              {isLoading ? (
                "Join professionals and students who trust CometLens for private, AI-powered market intelligence."
              ) : (
                <>
                  Join <span className="font-semibold text-primary">{formatNumber(stats.uniqueSessions)}+ users</span> who have made <span className="font-semibold text-primary">{formatNumber(stats.totalQueries)}+ queries</span> with CometLens for private, AI-powered market intelligence.
                </>
              )}
            </p>
          </div>

          {/* CTA buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center pt-4">
            <Button 
              size="lg"
              onClick={() => navigate('/dashboard')}
              className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-[var(--shadow-glow)] transition-all hover:scale-105 text-lg px-8 h-14"
            >
              Get Started
              <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
            <Button 
              size="lg" 
              variant="outline"
              onClick={() => navigate('/dashboard')}
              className="border-primary/30 hover:bg-primary/10 text-lg px-8 h-14"
            >
              View Dashboard
            </Button>
          </div>

          {/* Trust indicators */}
          <div className="pt-8 flex flex-col sm:flex-row items-center justify-center gap-8 text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-primary" />
              <span>100% Local Processing</span>
            </div>
            <div className="hidden sm:block w-1 h-1 rounded-full bg-muted-foreground/30" />
            <div className="flex items-center gap-2">
              <span>No Credit Card Required</span>
            </div>
            <div className="hidden sm:block w-1 h-1 rounded-full bg-muted-foreground/30" />
            <div className="flex items-center gap-2">
              <span>Free Forever Plan</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CTA;
