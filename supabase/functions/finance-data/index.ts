import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { 
      status: 200,
      headers: corsHeaders 
    });
  }

  try {
    // Validate request body
    let body;
    try {
      body = await req.json();
    } catch (e) {
      return new Response(
        JSON.stringify({ error: "Invalid request body. Expected JSON." }),
        { 
          status: 400, 
          headers: { 
            ...corsHeaders, 
            "Content-Type": "application/json" 
          } 
        }
      );
    }

    const { symbol, period = "1mo", interval = "1d", perplexityApiKey, geminiApiKey } = body;
    
    if (!symbol || typeof symbol !== 'string' || symbol.trim().length === 0) {
      return new Response(
        JSON.stringify({ error: "Symbol is required and must be a non-empty string." }),
        { 
          status: 400, 
          headers: { 
            ...corsHeaders, 
            "Content-Type": "application/json" 
          } 
        }
      );
    }

    console.log("Finance data request:", symbol, period, interval);

    // Extract stock symbol (handle formats like "AAPL", "$AAPL", "TSLA")
    const cleanSymbol = symbol.toUpperCase().replace(/[\$\.]/g, '');

    // Use Yahoo Finance API (free, no API key needed)
    const baseUrl = "https://query1.finance.yahoo.com/v8/finance/chart";
    
    // Fetch stock data
    const chartUrl = `${baseUrl}/${cleanSymbol}?interval=${interval}&range=${period}`;
    
    const chartResponse = await fetch(chartUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0",
      },
    });

    if (!chartResponse.ok) {
      throw new Error(`Failed to fetch chart data: ${chartResponse.status}`);
    }

    const chartData = await chartResponse.json();
    
    if (!chartData.chart || !chartData.chart.result || chartData.chart.result.length === 0) {
    return new Response(
      JSON.stringify({ error: "No data found for symbol. Please check the symbol and try again." }),
      { 
        status: 404, 
        headers: { 
          ...corsHeaders, 
          "Content-Type": "application/json" 
        } 
      }
    );
    }

    const result = chartData.chart.result[0];
    const meta = result.meta;
    const timestamps = result.timestamp || [];
    const quotes = result.indicators?.quote?.[0] || {};

    // Format historical data
    const history = timestamps.map((ts: number, i: number) => ({
      date: new Date(ts * 1000).toISOString().split('T')[0],
      timestamp: ts * 1000,
      open: quotes.open?.[i] || null,
      high: quotes.high?.[i] || null,
      low: quotes.low?.[i] || null,
      close: quotes.close?.[i] || null,
      volume: quotes.volume?.[i] || null,
    })).filter((h: any) => h.close !== null);

    // Get company info
    const profileUrl = `https://query2.finance.yahoo.com/v10/finance/quoteSummary/${cleanSymbol}?modules=summaryProfile,financialData,defaultKeyStatistics`;
    let profile = null;
    let financials = null;

    try {
      const profileResponse = await fetch(profileUrl, {
        headers: {
          "User-Agent": "Mozilla/5.0",
        },
      });

      if (profileResponse.ok) {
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
          };
        }
      }
    } catch (e) {
      console.log("Profile data fetch failed, continuing without it:", e);
    }

    // Fetch news using Perplexity API
    let news = [];
    try {
      const PERPLEXITY_API_KEY = perplexityApiKey || Deno.env.get("PERPLEXITY_API_KEY");
      const GEMINI_API_KEY = geminiApiKey || Deno.env.get("GEMINI_API_KEY") || Deno.env.get("LOVABLE_API_KEY");
      
      if (PERPLEXITY_API_KEY) {
        console.log("Fetching news from Perplexity API for:", cleanSymbol);
        
        // Step 1: Fetch news from Perplexity
        const perplexityResponse = await fetch("https://api.perplexity.ai/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${PERPLEXITY_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "sonar",
            messages: [
              {
                role: "system",
                content: "You are a financial news aggregator. Provide recent news articles about the requested stock symbol. Include title, source, publication date, and URL for each article."
              },
              {
                role: "user",
                content: `Get the latest news articles about ${cleanSymbol} stock. Include recent developments, earnings, analyst ratings, and market movements. Provide at least 5 recent articles with titles, sources, dates, and URLs.`
              }
            ],
            temperature: 0.2,
            max_tokens: 1500,
            return_images: false,
            search_recency_filter: "week",
          }),
        });

        if (perplexityResponse.ok) {
          const perplexityData = await perplexityResponse.json();
          const rawNewsContent = perplexityData.choices?.[0]?.message?.content || "";
          const citations = perplexityData.citations || [];

          // Step 2: Format news using Gemini if available
          let formattedNewsContent = rawNewsContent;
          
          if (GEMINI_API_KEY && rawNewsContent) {
            try {
              const geminiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  "Authorization": `Bearer ${GEMINI_API_KEY}`,
                },
                body: JSON.stringify({
                  model: "google/gemini-2.5-flash",
                  messages: [
                    {
                      role: "system",
                      content: "Extract and format news articles from the provided content. Return a JSON array with this structure:\n[\n  {\n    \"title\": \"Article title\",\n    \"publisher\": \"Source name\",\n    \"url\": \"Article URL\",\n    \"publishedAt\": \"ISO date string\"\n  }\n]\n\nExtract up to 5 most recent articles. If dates are not available, use current date."
                    },
                    {
                      role: "user",
                      content: `Extract news articles from this content about ${cleanSymbol}:\n\n${rawNewsContent}\n\nCitations:\n${citations.join('\n')}`
                    }
                  ],
                  temperature: 0.3,
                  max_tokens: 1000,
                }),
              });

              if (geminiResponse.ok) {
                const geminiData = await geminiResponse.json();
                const formatted = geminiData.choices?.[0]?.message?.content;
                
                if (formatted) {
                  // Try to parse JSON from response
                  try {
                    const jsonMatch = formatted.match(/\[[\s\S]*\]/);
                    if (jsonMatch) {
                      const parsedNews = JSON.parse(jsonMatch[0]);
                      if (Array.isArray(parsedNews) && parsedNews.length > 0) {
                        news = parsedNews.slice(0, 5).map((item: any) => ({
                          title: item.title || "News Article",
                          url: item.url || citations[0] || "#",
                          publisher: item.publisher || "Financial News",
                          publishedAt: item.publishedAt || new Date().toISOString(),
                        }));
                        console.log("News formatted successfully with Gemini");
                      }
                    }
                  } catch (e) {
                    console.log("Failed to parse Gemini news response, using citations");
                  }
                }
              }
            } catch (e) {
              console.log("Gemini formatting failed:", e);
            }
          }

          // Fallback: Use citations as news if Gemini didn't work
          if (news.length === 0 && citations.length > 0) {
            news = citations.slice(0, 5).map((url: string, idx: number) => ({
              title: `News Article ${idx + 1} about ${cleanSymbol}`,
              url: url,
              publisher: "Financial News",
              publishedAt: new Date().toISOString(),
            }));
            console.log("Using citations as news fallback");
          }
        } else {
          console.log("Perplexity news fetch failed, trying Yahoo Finance fallback");
          throw new Error("Perplexity failed");
        }
      } else {
        throw new Error("No Perplexity API key");
      }
    } catch (e) {
      console.log("Perplexity news fetch failed, using Yahoo Finance fallback:", e);
      // Fallback to Yahoo Finance
      try {
        const newsUrl = `https://query2.finance.yahoo.com/v1/finance/search?q=${cleanSymbol}&quotesCount=1&newsCount=10`;
        const newsResponse = await fetch(newsUrl, {
          headers: {
            "User-Agent": "Mozilla/5.0",
          },
        });

        if (newsResponse.ok) {
          const newsData = await newsResponse.json();
          news = (newsData.news || []).slice(0, 5).map((item: any) => ({
            title: item.title,
            url: item.link,
            publisher: item.publisher,
            publishedAt: item.providerPublishTime ? new Date(item.providerPublishTime * 1000).toISOString() : null,
          }));
        }
      } catch (fallbackError) {
        console.log("Yahoo Finance fallback also failed:", fallbackError);
      }
    }

    const response = {
      symbol: cleanSymbol,
      companyName: meta?.longName || cleanSymbol,
      currency: meta?.currency || "USD",
      exchange: meta?.exchangeName || "N/A",
      currentPrice: meta?.regularMarketPrice || null,
      previousClose: meta?.previousClose || null,
      change: meta?.regularMarketPrice && meta?.previousClose 
        ? meta.regularMarketPrice - meta.previousClose 
        : null,
      changePercent: meta?.regularMarketPrice && meta?.previousClose
        ? ((meta.regularMarketPrice - meta.previousClose) / meta.previousClose) * 100
        : null,
      high52Week: meta?.fiftyTwoWeekHigh || null,
      low52Week: meta?.fiftyTwoWeekLow || null,
      volume: meta?.regularMarketVolume || null,
      marketCap: financials?.marketCap || null,
      peRatio: financials?.peRatio || null,
      earningsPerShare: financials?.earningsPerShare || null,
      revenue: financials?.revenue || null,
      profitMargin: financials?.profitMargin || null,
      profile: profile ? {
        industry: profile.industry,
        sector: profile.sector,
        website: profile.website,
        description: profile.longBusinessSummary || profile.description,
      } : null,
      history,
      news,
      lastUpdate: new Date().toISOString(),
    };

    console.log("Finance data fetched successfully");

    return new Response(
      JSON.stringify(response),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Error in finance-data function:", error);
    
    const errorMessage = error instanceof Error 
      ? error.message 
      : typeof error === 'string' 
        ? error 
        : "Unknown error occurred";
    
    return new Response(
      JSON.stringify({ 
        error: errorMessage,
        hint: "Please check the stock symbol and try again"
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});

