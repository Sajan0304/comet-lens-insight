import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  TrendingUp,
  TrendingDown,
  Building2,
  DollarSign,
  Percent,
  BarChart3,
} from "lucide-react";
import { cn } from "@/lib/utils";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { YouTubeVideos } from "@/components/YouTubeVideos";

interface StockData {
  symbol: string;
  companyName: string;
  currentPrice: number | null;
  changePercent: number | null;
  peRatio: number | null;
  marketCap: number | null;
  profitMargin: number | null;
  high52Week: number | null;
  low52Week: number | null;
  exchange: string;
  financials?: any;
  error?: string;
}

interface StockComparisonProps {
  stocks: StockData[];
  comparisonAnalysis?: string | null;
}

export const StockComparison = ({ stocks, comparisonAnalysis }: StockComparisonProps) => {
  const formatNumber = (num: number | null) => {
    if (num === null || num === undefined) return "N/A";
    if (Math.abs(num) >= 1e12) return `$${(num / 1e12).toFixed(2)}T`;
    if (Math.abs(num) >= 1e9) return `$${(num / 1e9).toFixed(2)}B`;
    if (Math.abs(num) >= 1e6) return `$${(num / 1e6).toFixed(2)}M`;
    if (Math.abs(num) >= 1e3) return `$${(num / 1e3).toFixed(2)}K`;
    return `$${num.toFixed(2)}`;
  };

  const validStocks = stocks.filter((s) => !s.error);

  if (validStocks.length === 0) {
    return (
      <Card className="p-6">
        <p className="text-muted-foreground">Unable to load stock comparison data.</p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Comparison Table */}
      <Card className="p-6">
        <div className="flex items-center gap-2 mb-6">
          <BarChart3 className="w-5 h-5 text-primary" />
          <h3 className="text-lg font-semibold">Stock Comparison</h3>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Metric</TableHead>
                {validStocks.map((stock) => (
                  <TableHead key={stock.symbol} className="text-center">
                    <div>
                      <div className="font-semibold">{stock.symbol}</div>
                      <div className="text-xs text-muted-foreground">{stock.companyName}</div>
                    </div>
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell className="font-medium">Current Price</TableCell>
                {validStocks.map((stock) => (
                  <TableCell key={stock.symbol} className="text-center">
                    <div className="space-y-1">
                      <div className="font-semibold">
                        {stock.currentPrice !== null && stock.currentPrice !== undefined
                          ? `$${stock.currentPrice.toFixed(2)}`
                          : "N/A"}
                      </div>
                      {stock.changePercent !== null && stock.changePercent !== undefined && (
                        <Badge
                          variant={stock.changePercent >= 0 ? "default" : "destructive"}
                          className="text-xs"
                        >
                          {stock.changePercent >= 0 ? (
                            <TrendingUp className="w-3 h-3 mr-1" />
                          ) : (
                            <TrendingDown className="w-3 h-3 mr-1" />
                          )}
                          {stock.changePercent >= 0 ? "+" : ""}
                          {stock.changePercent.toFixed(2)}%
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                ))}
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">P/E Ratio</TableCell>
                {validStocks.map((stock) => (
                  <TableCell key={stock.symbol} className="text-center">
                    {stock.peRatio !== null && stock.peRatio !== undefined ? stock.peRatio.toFixed(2) : "N/A"}
                  </TableCell>
                ))}
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">Market Cap</TableCell>
                {validStocks.map((stock) => (
                  <TableCell key={stock.symbol} className="text-center">
                    {formatNumber(stock.marketCap)}
                  </TableCell>
                ))}
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">Profit Margin</TableCell>
                {validStocks.map((stock) => (
                  <TableCell key={stock.symbol} className="text-center">
                    {stock.profitMargin !== null && stock.profitMargin !== undefined
                      ? `${(stock.profitMargin * 100).toFixed(2)}%`
                      : "N/A"}
                  </TableCell>
                ))}
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">52 Week High</TableCell>
                {validStocks.map((stock) => (
                  <TableCell key={stock.symbol} className="text-center text-green-600">
                    {stock.high52Week !== null && stock.high52Week !== undefined ? `$${stock.high52Week.toFixed(2)}` : "N/A"}
                  </TableCell>
                ))}
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">52 Week Low</TableCell>
                {validStocks.map((stock) => (
                  <TableCell key={stock.symbol} className="text-center text-red-600">
                    {stock.low52Week !== null && stock.low52Week !== undefined ? `$${stock.low52Week.toFixed(2)}` : "N/A"}
                  </TableCell>
                ))}
              </TableRow>
              <TableRow>
                <TableCell className="font-medium">Exchange</TableCell>
                {validStocks.map((stock) => (
                  <TableCell key={stock.symbol} className="text-center">
                    {stock.exchange}
                  </TableCell>
                ))}
              </TableRow>
            </TableBody>
          </Table>
        </div>
      </Card>

      {/* AI Comparison Analysis */}
      {comparisonAnalysis && (
        <Card className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-5 h-5 text-primary" />
            <h3 className="text-lg font-semibold">Comparison Analysis</h3>
          </div>
          <div className="prose prose-sm max-w-none dark:prose-invert">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{comparisonAnalysis}</ReactMarkdown>
          </div>
        </Card>
      )}

      {/* Educational Notes */}
      <Card className="p-4 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950/20 dark:to-purple-950/20 border-blue-200 dark:border-blue-800">
        <div className="flex items-start gap-3">
          <Building2 className="w-5 h-5 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
          <div>
            <h4 className="font-semibold text-blue-900 dark:text-blue-100 mb-1">
              📚 Learning Tip: Comparing Stocks
            </h4>
            <p className="text-sm text-blue-800 dark:text-blue-200">
              When comparing stocks, look at P/E ratios (lower often means better value), market cap
              (company size), and profit margins (efficiency). Remember to compare companies within the
              same industry for the most meaningful insights.
            </p>
          </div>
        </div>
      </Card>

      {/* YouTube Videos for Each Stock */}
      {validStocks.map((stock) => (
        <YouTubeVideos
          key={stock.symbol}
          stockSymbol={stock.symbol}
          companyName={stock.companyName}
          maxVideos={2}
        />
      ))}
    </div>
  );
};

