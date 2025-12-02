import { Button } from "@/components/ui/button";
import { Menu, Sparkles, History } from "lucide-react";
import { useNavigate } from "react-router-dom";

const Navbar = () => {
  const navigate = useNavigate();

  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-lg border-b border-border/50">
      <div className="container mx-auto px-6">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <button 
            onClick={() => navigate('/')}
            className="flex items-center gap-2 hover:opacity-80 transition-opacity"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="text-xl font-bold">StockSense.AI</span>
          </button>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-8">
            <button onClick={() => scrollToSection('features')} className="text-sm hover:text-primary transition-colors">
              Features
            </button>
            <button onClick={() => scrollToSection('users')} className="text-sm hover:text-primary transition-colors">
              Who It's For
            </button>
            <button onClick={() => navigate('/chat')} className="text-sm hover:text-primary transition-colors">
              Chat
            </button>
            <button onClick={() => navigate('/dashboard')} className="text-sm hover:text-primary transition-colors">
              Dashboard
            </button>
            <button onClick={() => navigate('/learning')} className="text-sm hover:text-primary transition-colors">
              Learning
            </button>
          </div>

          {/* CTA Buttons */}
          <div className="flex items-center gap-4">
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => navigate('/dashboard')}
              className="hidden sm:flex border-primary/30 hover:bg-primary/10 gap-2"
            >
              <History className="w-4 h-4" />
              History
            </Button>
            <Button 
              size="sm"
              onClick={() => navigate('/chat')}
              className="bg-primary hover:bg-primary/90"
            >
              Start Chat
            </Button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
