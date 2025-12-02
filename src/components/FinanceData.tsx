import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip as InfoTooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  AreaChart,
} from "recharts";
import { TrendingUp, TrendingDown, BarChart3, Newspaper, Building2, DollarSign, Percent, Info, BookOpen } from "lucide-react";
import { cn } from "@/lib/utils";

interface FinanceDataProps {
  data: {
    symbol: string;
    companyName: string;
    currency: string;
    exchange: string;
    currentPrice: number | null;
    previousClose: number | null;
    change: number | null;
    changePercent: number | null;
    high52Week: number | null;
    low52Week: number | null;
    volume: number | null;
    marketCap: number | null;
    peRatio: number | null;
    earningsPerShare: number | null;
    revenue: number | null;
    profitMargin: number | null;
    profile: {
      industry: string;
      sector: string;
      website: string;
      description: string;
    } | null;
    history: Array<{
      date: string;
      timestamp: number;
      open: number | null;
      high: number | null;
      low: number | null;
      close: number | null;
      volume: number | null;
    }>;
    news: Array<{
      title: string;
      url: string;
      publisher: string;
      publishedAt: string | null;
    }>;
    lastUpdate: string;
  };
}

export const FinanceData = ({ data }: FinanceDataProps) => {
  const isPositive = (data.change ?? 0) >= 0;
  
  // Format large numbers
  const formatNumber = (num: number | null) => {
    if (num === null || num === undefined) return "N/A";
    if (Math.abs(num) >= 1e12) return `${(num / 1e12).toFixed(2)}T`;
    if (Math.abs(num) >= 1e9) return `${(num / 1e9).toFixed(2)}B`;
    if (Math.abs(num) >= 1e6) return `${(num / 1e6).toFixed(2)}M`;
    if (Math.abs(num) >= 1e3) return `${(num / 1e3).toFixed(2)}K`;
    return num.toFixed(2);
  };

  // Prepare chart data
  const chartData = data.history.map((item) => ({
    date: new Date(item.date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    timestamp: item.timestamp,
    price: item.close,
    volume: item.volume,
  }));

  return (
    <div className="space-y-4">
      {/* Header with Stock Info */}
      <Card className="p-6 bg-gradient-to-br from-background to-muted/20">
        <div className="flex items-start justify-between mb-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h2 className="text-2xl font-bold">{data.symbol}</h2>
              <Badge variant="outline" className="text-xs">
                {data.exchange}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">{data.companyName}</p>
            {data.profile && (
              <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Building2 className="w-3 h-3" />
                  {data.profile.sector}
                </span>
                <span>•</span>
                <span>{data.profile.industry}</span>
              </div>
            )}
          </div>
          <div className="text-right">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-3xl font-bold">
                {data.currentPrice !== null ? `$${data.currentPrice.toFixed(2)}` : "N/A"}
              </span>
              {data.change !== null && data.changePercent !== null && (
                <Badge
                  variant={isPositive ? "default" : "destructive"}
                  className="text-xs px-2 py-0.5"
                >
                  {isPositive ? (
                    <TrendingUp className="w-3 h-3 mr-1" />
                  ) : (
                    <TrendingDown className="w-3 h-3 mr-1" />
                  )}
                  {isPositive ? "+" : ""}
                  {data.changePercent.toFixed(2)}%
                </Badge>
              )}
            </div>
            {data.change !== null && (
              <p className={cn("text-sm", isPositive ? "text-green-600" : "text-red-600")}>
                {isPositive ? "+" : ""}{data.currency} {data.change.toFixed(2)}
              </p>
            )}
          </div>
        </div>
      </Card>

      {/* Tabs for different views */}
      <Tabs defaultValue="chart" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="chart">
            <BarChart3 className="w-4 h-4 mr-2" />
            Chart
          </TabsTrigger>
          <TabsTrigger value="data">Key Metrics</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
          <TabsTrigger value="news">
            <Newspaper className="w-4 h-4 mr-2" />
            News
          </TabsTrigger>
        </TabsList>

        {/* Chart Tab */}
        <TabsContent value="chart" className="mt-4">
          <Card className="p-4">
            <h3 className="text-lg font-semibold mb-4">Price Chart</h3>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="5%"
                      stopColor={isPositive ? "#22c55e" : "#ef4444"}
                      stopOpacity={0.3}
                    />
                    <stop
                      offset="95%"
                      stopColor={isPositive ? "#22c55e" : "#ef4444"}
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis
                  dataKey="date"
                  className="text-xs"
                  tick={{ fontSize: 12 }}
                />
                <YAxis
                  className="text-xs"
                  tick={{ fontSize: 12 }}
                  domain={["auto", "auto"]}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--background))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "6px",
                  }}
                  formatter={(value: any) => `$${Number(value).toFixed(2)}`}
                />
                <Area
                  type="monotone"
                  dataKey="price"
                  stroke={isPositive ? "#22c55e" : "#ef4444"}
                  fillOpacity={1}
                  fill="url(#colorPrice)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </Card>
        </TabsContent>

        {/* Key Metrics Tab */}
        <TabsContent value="data" className="mt-4">
          {/* Educational Banner */}
          <Card className="p-4 mb-4 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950/20 dark:to-purple-950/20 border-blue-200 dark:border-blue-800">
            <div className="flex items-start gap-3">
              <BookOpen className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-blue-900 dark:text-blue-100 mb-1">📚 Learning Mode: Key Stock Metrics</h3>
                <p className="text-sm text-blue-800 dark:text-blue-200">
                  Hover over the <Info className="w-3.5 h-3.5 inline mx-1" /> icons to learn what each metric means and why it matters for stock analysis.
                </p>
              </div>
            </div>
          </Card>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="p-4">
              <h3 className="text-sm font-medium text-muted-foreground mb-3">Market Data</h3>
              <TooltipProvider>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm flex items-center gap-1">
                      Previous Close
                      <InfoTooltip>
                        <TooltipTrigger asChild>
                          <Info className="w-3.5 h-3.5 text-muted-foreground cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs">
                          <p className="text-xs">The last trading price when the market closed yesterday. Used as a baseline to calculate today's change.</p>
                        </TooltipContent>
                      </InfoTooltip>
                    </span>
                    <span className="font-medium">
                      {data.previousClose !== null ? `$${data.previousClose.toFixed(2)}` : "N/A"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm flex items-center gap-1">
                      52 Week High
                      <InfoTooltip>
                        <TooltipTrigger asChild>
                          <Info className="w-3.5 h-3.5 text-muted-foreground cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs">
                          <p className="text-xs">The highest price the stock reached in the past year. If current price is near this, it might face resistance.</p>
                        </TooltipContent>
                      </InfoTooltip>
                    </span>
                    <span className="font-medium text-green-600">
                      {data.high52Week !== null ? `$${data.high52Week.toFixed(2)}` : "N/A"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm flex items-center gap-1">
                      52 Week Low
                      <InfoTooltip>
                        <TooltipTrigger asChild>
                          <Info className="w-3.5 h-3.5 text-muted-foreground cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs">
                          <p className="text-xs">The lowest price in the past year. If current price is near this, it might find support or signal concerns.</p>
                        </TooltipContent>
                      </InfoTooltip>
                    </span>
                    <span className="font-medium text-red-600">
                      {data.low52Week !== null ? `$${data.low52Week.toFixed(2)}` : "N/A"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm flex items-center gap-1">
                      Volume
                      <InfoTooltip>
                        <TooltipTrigger asChild>
                          <Info className="w-3.5 h-3.5 text-muted-foreground cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs">
                          <p className="text-xs">Number of shares traded today. High volume indicates strong interest and liquidity. Low volume may mean harder to buy/sell.</p>
                        </TooltipContent>
                      </InfoTooltip>
                    </span>
                    <span className="font-medium">{formatNumber(data.volume)}</span>
                  </div>
                </div>
              </TooltipProvider>
            </Card>

            <Card className="p-4">
              <h3 className="text-sm font-medium text-muted-foreground mb-3">Financials</h3>
              <TooltipProvider>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm flex items-center gap-1">
                      <DollarSign className="w-3 h-3" />
                      Market Cap
                      <InfoTooltip>
                        <TooltipTrigger asChild>
                          <Info className="w-3.5 h-3.5 text-muted-foreground cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs">
                          <p className="text-xs">Total value of all shares (Price × Shares Outstanding). Indicates company size: Small-cap (&lt;$2B), Mid-cap ($2-10B), Large-cap (&gt;$10B).</p>
                        </TooltipContent>
                      </InfoTooltip>
                    </span>
                    <span className="font-medium">
                      {data.marketCap !== null ? `$${formatNumber(data.marketCap)}` : "N/A"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm flex items-center gap-1">
                      <Percent className="w-3 h-3" />
                      P/E Ratio
                      <InfoTooltip>
                        <TooltipTrigger asChild>
                          <Info className="w-3.5 h-3.5 text-muted-foreground cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs">
                          <p className="text-xs">Price-to-Earnings ratio. Shows how much you pay for $1 of earnings. High P/E = expensive/growth stock. Low P/E = value stock or concerns. Compare to industry average.</p>
                        </TooltipContent>
                      </InfoTooltip>
                    </span>
                    <span className="font-medium">
                      {data.peRatio !== null ? data.peRatio.toFixed(2) : "N/A"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm flex items-center gap-1">
                      EPS
                      <InfoTooltip>
                        <TooltipTrigger asChild>
                          <Info className="w-3.5 h-3.5 text-muted-foreground cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs">
                          <p className="text-xs">Earnings Per Share. Net profit divided by shares outstanding. Higher EPS = more profitable. Look for consistent EPS growth over time.</p>
                        </TooltipContent>
                      </InfoTooltip>
                    </span>
                    <span className="font-medium">
                      {data.earningsPerShare !== null
                        ? `$${data.earningsPerShare.toFixed(2)}`
                        : "N/A"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm flex items-center gap-1">
                      Revenue
                      <InfoTooltip>
                        <TooltipTrigger asChild>
                          <Info className="w-3.5 h-3.5 text-muted-foreground cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs">
                          <p className="text-xs">Total money generated from sales before expenses. Growing revenue = expanding business. Check if revenue growth is sustainable.</p>
                        </TooltipContent>
                      </InfoTooltip>
                    </span>
                    <span className="font-medium">
                      {data.revenue !== null ? `$${formatNumber(data.revenue)}` : "N/A"}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm flex items-center gap-1">
                      Profit Margin
                      <InfoTooltip>
                        <TooltipTrigger asChild>
                          <Info className="w-3.5 h-3.5 text-muted-foreground cursor-help" />
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs">
                          <p className="text-xs">Percentage of revenue that becomes profit. Higher margins = more efficient. Compare to competitors. Tech often has higher margins than retail.</p>
                        </TooltipContent>
                      </InfoTooltip>
                    </span>
                    <span className="font-medium">
                      {data.profitMargin !== null
                        ? `${(data.profitMargin * 100).toFixed(2)}%`
                        : "N/A"}
                    </span>
                  </div>
                </div>
              </TooltipProvider>
            </Card>
          </div>

          {data.profile?.description && (
            <Card className="p-4 mt-4">
              <h3 className="text-sm font-medium text-muted-foreground mb-2">Company Description</h3>
              <p className="text-sm leading-relaxed line-clamp-4">{data.profile.description}</p>
            </Card>
          )}
        </TabsContent>

        {/* History Tab */}
        <TabsContent value="history" className="mt-4">
          <Card className="p-4">
            <h3 className="text-lg font-semibold mb-4">Price History</h3>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Open</TableHead>
                    <TableHead>High</TableHead>
                    <TableHead>Low</TableHead>
                    <TableHead>Close</TableHead>
                    <TableHead>Volume</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.history.slice(-10).reverse().map((row, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="font-medium">
                        {new Date(row.date).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        {row.open !== null ? `$${row.open.toFixed(2)}` : "N/A"}
                      </TableCell>
                      <TableCell className="text-green-600">
                        {row.high !== null ? `$${row.high.toFixed(2)}` : "N/A"}
                      </TableCell>
                      <TableCell className="text-red-600">
                        {row.low !== null ? `$${row.low.toFixed(2)}` : "N/A"}
                      </TableCell>
                      <TableCell className="font-medium">
                        {row.close !== null ? `$${row.close.toFixed(2)}` : "N/A"}
                      </TableCell>
                      <TableCell>{formatNumber(row.volume)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </Card>
        </TabsContent>

        {/* News Tab */}
        <TabsContent value="news" className="mt-4">
          <Card className="p-4">
            <h3 className="text-lg font-semibold mb-4">Latest News</h3>
            {data.news.length === 0 ? (
              <p className="text-sm text-muted-foreground">No news available</p>
            ) : (
              <div className="space-y-4">
                {data.news.map((item, idx) => (
                  <div
                    key={idx}
                    className="border-b last:border-b-0 pb-4 last:pb-0 hover:bg-muted/50 rounded p-2 -m-2 transition-colors"
                  >
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block"
                    >
                      <h4 className="font-medium mb-1 hover:text-primary transition-colors">
                        {item.title}
                      </h4>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span>{item.publisher}</span>
                        {item.publishedAt && (
                          <>
                            <span>•</span>
                            <span>
                              {new Date(item.publishedAt).toLocaleDateString()}
                            </span>
                          </>
                        )}
                      </div>
                    </a>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

