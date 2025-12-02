import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    let body;
    try {
      body = await req.json();
    } catch (e) {
      return new Response(
        JSON.stringify({ error: "Invalid request body. Expected JSON." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { symbols, apiKey } = body;
    
    if (!symbols || !Array.isArray(symbols) || symbols.length < 2) {
      return new Response(
        JSON.stringify({ error: "At least 2 stock symbols are required for comparison." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("Comparing stocks:", symbols);

    // Fetch data for all symbols in parallel
    const stockDataPromises = symbols.map(async (symbol: string) => {
      const cleanSymbol = symbol.toUpperCase().replace(/[\$\.]/g, '');
      
      const chartUrl = `https://query1.finance.yahoo.com/v8/finance/chart/${cleanSymbol}?interval=1d&range=1mo`;
      const profileUrl = `https://query2.finance.yahoo.com/v10/finance/quoteSummary/${cleanSymbol}?modules=summaryProfile,financialData,defaultKeyStatistics`;

      try {
        const [chartResponse, profileResponse] = await Promise.all([
          fetch(chartUrl, { headers: { "User-Agent": "Mozilla/5.0" } }),
          fetch(profileUrl, { headers: { "User-Agent": "Mozilla/5.0" } })
        ]);

        if (!chartResponse.ok) {
          return { symbol: cleanSymbol, error: "Failed to fetch chart data" };
        }

        const chartData = await chartResponse.json();
        const result = chartData.chart?.result?.[0];
        if (!result) {
          return { symbol: cleanSymbol, error: "No data found" };
        }

        const meta = result.meta || {};
        const timestamps = result.timestamp || [];
        const quotes = result.indicators?.quote?.[0] || {};
        
        const history = timestamps
          .map((ts: number, i: number) => ({
            date: new Date(ts * 1000).toISOString().split('T')[0],
            close: quotes.close?.[i] || null,
          }))
          .filter((h: any) => h.close !== null)
          .slice(-30); // Last 30 days

        let profile = null;
        let financials = null;

        if (profileResponse.ok) {
          try {
            const profileData = await profileResponse.json();
            if (profileData.quoteSummary?.result?.[0]) {
              const summary = profileData.quoteSummary.result[0];
              profile = summary.summaryProfile || null;
              financials = {
                marketCap: summary.defaultKeyStatistics?.marketCap?.raw || null,
                peRatio: summary.defaultKeyStatistics?.trailingPE?.raw || null,
                earningsPerShare: summary.defaultKeyStatistics?.trailingEps?.raw || null,
                revenue: summary.financialData?.totalRevenue?.raw || null,
                profitMargin: summary.financialData?.profitMargins?.raw || null,
                dividendYield: summary.defaultKeyStatistics?.dividendYield?.raw || null,
              };
            }
          } catch (e) {
            console.log(`Profile data parse failed for ${cleanSymbol}:`, e);
          }
        }

        return {
          symbol: cleanSymbol,
          companyName: meta.longName || cleanSymbol,
          currentPrice: meta.regularMarketPrice || null,
          previousClose: meta.previousClose || null,
          change: meta.regularMarketPrice && meta.previousClose 
            ? meta.regularMarketPrice - meta.previousClose 
            : null,
          changePercent: meta.regularMarketPrice && meta.previousClose
            ? ((meta.regularMarketPrice - meta.previousClose) / meta.previousClose) * 100
            : null,
          high52Week: meta.fiftyTwoWeekHigh || null,
          low52Week: meta.fiftyTwoWeekLow || null,
          volume: meta.regularMarketVolume || null,
          exchange: meta.exchangeName || "N/A",
          currency: meta.currency || "USD",
          profile,
          financials,
          history,
        };
      } catch (error) {
        console.error(`Error fetching data for ${symbol}:`, error);
        return { symbol: cleanSymbol, error: error instanceof Error ? error.message : "Unknown error" };
      }
    });

    const stocksData = await Promise.all(stockDataPromises);

    // Generate AI comparison analysis
    // Get API key from request body or environment variable
    const GEMINI_API_KEY = apiKey || Deno.env.get("GEMINI_API_KEY");
    let comparisonAnalysis = null;

    if (GEMINI_API_KEY) {
      try {
        const comparisonData = stocksData
          .filter((s: any) => !s.error)
          .map((s: any) => ({
            symbol: s.symbol,
            companyName: s.companyName,
            currentPrice: s.currentPrice,
            peRatio: s.financials?.peRatio,
            marketCap: s.financials?.marketCap,
            profitMargin: s.financials?.profitMargin,
            changePercent: s.changePercent,
          }));

        const analysisPrompt = `Compare these stocks for a student learning about stock analysis:

${comparisonData.map((s: any) => 
  `${s.symbol} (${s.companyName}): Price $${s.currentPrice}, P/E: ${s.peRatio || 'N/A'}, Market Cap: $${s.marketCap ? (s.marketCap / 1e9).toFixed(2) + 'B' : 'N/A'}, Profit Margin: ${s.profitMargin ? (s.profitMargin * 100).toFixed(2) + '%' : 'N/A'}, Change: ${s.changePercent?.toFixed(2) || 'N/A'}%`
).join('\n')}

Provide a clear comparison explaining:
1. Key differences in valuation metrics
2. Which stock might be better for different types of investors
3. Important factors students should consider when comparing stocks
4. What the metrics mean in simple terms

Keep it educational and beginner-friendly.`;

        const analysisResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${GEMINI_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "google/gemini-2.5-flash",
            messages: [
              {
                role: "system",
                content: "You are a stock market education assistant helping students understand stock comparisons."
              },
              {
                role: "user",
                content: analysisPrompt
              }
            ],
            stream: false,
            temperature: 0.7,
          }),
        });

        if (analysisResponse.ok) {
          const analysisData = await analysisResponse.json();
          comparisonAnalysis = analysisData.choices?.[0]?.message?.content;
        }
      } catch (e) {
        console.log("AI analysis generation failed:", e);
      }
    }

    return new Response(
      JSON.stringify({
        stocks: stocksData,
        comparisonAnalysis,
        comparedAt: new Date().toISOString(),
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error in compare-stocks function:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

