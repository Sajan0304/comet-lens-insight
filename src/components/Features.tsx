import { Brain, Lock, FolderKanban, TrendingUp, FileText, Zap } from "lucide-react";
import { Card } from "@/components/ui/card";
import privacyIcon from "@/assets/privacy-icon.png";
import aiIcon from "@/assets/ai-icon.png";
import researchIcon from "@/assets/research-icon.png";

const features = [
  {
    icon: aiIcon,
    title: "Interactive Learning",
    description: "Ask questions like 'What is PE Ratio?' or 'Compare Apple and Google stocks' and get AI-powered explanations tailored for students.",
    color: "from-primary to-accent"
  },
  {
    icon: privacyIcon,
    title: "Real-time Stock Data",
    description: "Access live stock prices, charts, and key metrics with educational explanations. Learn by analyzing real companies.",
    color: "from-accent to-primary"
  },
  {
    icon: researchIcon,
    title: "Quiz & Flashcards",
    description: "Automatically generate quizzes and flashcards from your learning sessions. Test your knowledge and memorize key concepts.",
    color: "from-primary to-accent"
  }
];

const additionalFeatures = [
  {
    icon: TrendingUp,
    title: "Stock Comparison",
    description: "Compare multiple stocks side-by-side with AI insights. Learn what makes companies different and how to evaluate investments."
  },
  {
    icon: FileText,
    title: "Learning Notes",
    description: "Save important explanations and insights from your research. Build your personal finance knowledge base over time."
  },
  {
    icon: Zap,
    title: "Trusted Sources",
    description: "Get information from Investopedia, NSE, Yahoo Finance, and other reliable sources with proper citations for your studies."
  }
];

const Features = () => {
  return (
    <section id="features" className="py-24 relative scroll-mt-16">
      <div className="container mx-auto px-6">
        {/* Section header */}
        <div className="text-center max-w-3xl mx-auto mb-16 space-y-4">
          <h2 className="text-4xl md:text-5xl font-bold">
            Learn Stock Market
            <span className="block bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              The Smart Way
            </span>
          </h2>
          <p className="text-xl text-muted-foreground">
            Everything you need to master stock analysis, from basic concepts to advanced metrics, with AI-powered learning tools
          </p>
        </div>

        {/* Main features */}
        <div className="grid md:grid-cols-3 gap-8 mb-16">
          {features.map((feature, index) => (
            <Card 
              key={index}
              className="p-8 bg-card/50 backdrop-blur-sm border-primary/20 hover:border-primary/40 transition-all hover:shadow-[var(--shadow-card)] group"
            >
              <div className="space-y-6">
                <div className="relative w-20 h-20 mx-auto">
                  <img 
                    src={feature.icon} 
                    alt={feature.title}
                    className="w-full h-full object-contain group-hover:scale-110 transition-transform"
                  />
                </div>
                <h3 className="text-2xl font-bold text-center">{feature.title}</h3>
                <p className="text-muted-foreground text-center leading-relaxed">
                  {feature.description}
                </p>
              </div>
            </Card>
          ))}
        </div>

        {/* Additional features grid */}
        <div className="grid md:grid-cols-3 gap-6">
          {additionalFeatures.map((feature, index) => (
            <Card 
              key={index}
              className="p-6 bg-secondary/50 backdrop-blur-sm border-primary/10 hover:bg-secondary/70 transition-all group"
            >
              <div className="flex items-start gap-4">
                <div className="p-3 rounded-lg bg-primary/10 group-hover:bg-primary/20 transition-colors">
                  <feature.icon className="w-6 h-6 text-primary" />
                </div>
                <div className="flex-1 space-y-2">
                  <h4 className="font-semibold">{feature.title}</h4>
                  <p className="text-sm text-muted-foreground">{feature.description}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Features;
