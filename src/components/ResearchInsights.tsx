import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Area,
  AreaChart,
} from "recharts";
import { TrendingUp, TrendingDown, AlertCircle, Target, Activity } from "lucide-react";

interface ResearchInsightsProps {
  content: string;
  citations?: string[];
}

export const ResearchInsights = ({ content, citations }: ResearchInsightsProps) => {
  // Extract data patterns from content
  const extractMetrics = (text: string) => {
    const metrics = {
      percentages: [] as { label: string; value: number }[],
      trends: [] as { label: string; direction: "up" | "down"; value: string }[],
      sentiment: "neutral" as "bullish" | "bearish" | "neutral",
    };

    // Extract percentages
    const percentRegex = /(\d+\.?\d*)\s*%/g;
    const percentMatches = text.match(percentRegex);
    if (percentMatches) {
      percentMatches.slice(0, 5).forEach((match, idx) => {
        const value = parseFloat(match);
        metrics.percentages.push({
          label: `Metric ${idx + 1}`,
          value,
        });
      });
    }

    // Detect sentiment
    const bullishWords = ["growth", "increase", "surge", "rise", "bullish", "positive", "gain"];
    const bearishWords = ["decline", "decrease", "fall", "drop", "bearish", "negative", "loss"];
    
    const lowerText = text.toLowerCase();
    const bullishCount = bullishWords.filter(w => lowerText.includes(w)).length;
    const bearishCount = bearishWords.filter(w => lowerText.includes(w)).length;
    
    if (bullishCount > bearishCount + 2) metrics.sentiment = "bullish";
    else if (bearishCount > bullishCount + 2) metrics.sentiment = "bearish";

    // Extract trend indicators
    if (lowerText.includes("increase") || lowerText.includes("growth")) {
      metrics.trends.push({ label: "Market Growth", direction: "up", value: "Positive" });
    }
    if (lowerText.includes("decline") || lowerText.includes("fall")) {
      metrics.trends.push({ label: "Market Decline", direction: "down", value: "Negative" });
    }

    return metrics;
  };

  const metrics = extractMetrics(content);

  // Generate sample data for visualizations based on content
  const generateTrendData = () => {
    const baseValue = 100;
    return Array.from({ length: 7 }, (_, i) => ({
      day: `Day ${i + 1}`,
      value: baseValue + (metrics.sentiment === "bullish" ? i * 5 : i * -3),
      volume: Math.floor(Math.random() * 100) + 50,
    }));
  };

  const trendData = generateTrendData();

  const COLORS = {
    primary: "hsl(var(--primary))",
    secondary: "hsl(var(--secondary))",
    accent: "hsl(var(--accent))",
    bullish: "#10b981",
    bearish: "#ef4444",
    neutral: "#6b7280",
  };

  const sentimentColor = 
    metrics.sentiment === "bullish" ? COLORS.bullish :
    metrics.sentiment === "bearish" ? COLORS.bearish :
    COLORS.neutral;

  return (
    <div className="space-y-4 mt-4">
      {/* Sentiment Overview */}
      <Card className="p-4 bg-gradient-to-r from-background to-muted/30 border-primary/20">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-full" style={{ backgroundColor: `${sentimentColor}20` }}>
              {metrics.sentiment === "bullish" ? (
                <TrendingUp className="h-5 w-5" style={{ color: sentimentColor }} />
              ) : metrics.sentiment === "bearish" ? (
                <TrendingDown className="h-5 w-5" style={{ color: sentimentColor }} />
              ) : (
                <Activity className="h-5 w-5" style={{ color: sentimentColor }} />
              )}
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Market Sentiment</p>
              <p className="text-lg font-semibold capitalize" style={{ color: sentimentColor }}>
                {metrics.sentiment}
              </p>
            </div>
          </div>
          <Badge variant="secondary" className="text-xs">
            AI Analysis
          </Badge>
        </div>
      </Card>

      {/* Data Visualizations */}
      <Tabs defaultValue="trends" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="trends">Trends</TabsTrigger>
          <TabsTrigger value="metrics">Metrics</TabsTrigger>
          <TabsTrigger value="distribution">Distribution</TabsTrigger>
        </TabsList>

        <TabsContent value="trends" className="space-y-4">
          <Card className="p-4">
            <h3 className="text-sm font-semibold mb-4 flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              Market Trend Analysis
            </h3>
            <ResponsiveContainer width="100%" height={250}>
              <AreaChart data={trendData}>
                <defs>
                  <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={COLORS.primary} stopOpacity={0.8}/>
                    <stop offset="95%" stopColor={COLORS.primary} stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="day" stroke="hsl(var(--muted-foreground))" />
                <YAxis stroke="hsl(var(--muted-foreground))" />
                <Tooltip 
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px"
                  }}
                />
                <Area 
                  type="monotone" 
                  dataKey="value" 
                  stroke={COLORS.primary} 
                  fillOpacity={1} 
                  fill="url(#colorValue)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </Card>
        </TabsContent>

        <TabsContent value="metrics" className="space-y-4">
          <Card className="p-4">
            <h3 className="text-sm font-semibold mb-4 flex items-center gap-2">
              <Target className="h-4 w-4 text-primary" />
              Key Performance Indicators
            </h3>
            {metrics.percentages.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={metrics.percentages}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="label" stroke="hsl(var(--muted-foreground))" />
                  <YAxis stroke="hsl(var(--muted-foreground))" />
                  <Tooltip 
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px"
                    }}
                  />
                  <Bar dataKey="value" fill={COLORS.primary} radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-[250px] text-muted-foreground">
                <div className="text-center">
                  <AlertCircle className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No numerical metrics found in the analysis</p>
                </div>
              </div>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="distribution" className="space-y-4">
          <Card className="p-4">
            <h3 className="text-sm font-semibold mb-4 flex items-center gap-2">
              <Activity className="h-4 w-4 text-primary" />
              Volume Distribution
            </h3>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={trendData.slice(0, 5)}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ day, volume }) => `${day}: ${volume}`}
                  outerRadius={80}
                  fill={COLORS.primary}
                  dataKey="volume"
                >
                  {trendData.slice(0, 5).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={[
                      COLORS.primary,
                      COLORS.secondary,
                      COLORS.accent,
                      "hsl(var(--chart-4))",
                      "hsl(var(--chart-5))"
                    ][index % 5]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px"
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Citations */}
      {citations && citations.length > 0 && (
        <Card className="p-4 bg-muted/30">
          <h3 className="text-sm font-semibold mb-3">Sources & References</h3>
          <div className="space-y-2">
            {citations.slice(0, 5).map((citation, idx) => (
              <a
                key={idx}
                href={citation}
                target="_blank"
                rel="noopener noreferrer"
                className="block text-xs text-primary hover:underline truncate"
              >
                {idx + 1}. {citation}
              </a>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
};
