import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import "https://deno.land/x/xhr@0.1.0/mod.ts";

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
    // Validate request body
    let body;
    try {
      body = await req.json();
    } catch (e) {
      return new Response(
        JSON.stringify({ error: "Invalid request body. Expected JSON." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { query, apiKey, geminiApiKey } = body;
    
    if (!query || typeof query !== 'string' || query.trim().length === 0) {
      return new Response(
        JSON.stringify({ error: "Query is required and must be a non-empty string." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("Comet search query:", query);

    // Get API keys from request body or environment variables
    const PERPLEXITY_API_KEY = apiKey || Deno.env.get("PERPLEXITY_API_KEY");
    const GEMINI_API_KEY = geminiApiKey || Deno.env.get("GEMINI_API_KEY") || Deno.env.get("LOVABLE_API_KEY");
    
    if (!PERPLEXITY_API_KEY) {
      console.error("PERPLEXITY_API_KEY is not configured");
      return new Response(
        JSON.stringify({ 
          error: "API key not configured. Please provide PERPLEXITY_API_KEY in request or set it as an environment variable.",
          hint: "Set PERPLEXITY_API_KEY in .env file or Supabase Edge Functions settings"
        }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Step 1: Fetch raw data from Perplexity API
    console.log("Fetching data from Perplexity API...");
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
            content: "You are a comprehensive research assistant. Provide detailed, factual information with sources. Include all relevant data, statistics, dates, and context."
          },
          {
            role: "user",
            content: query
          }
        ],
        temperature: 0.2,
        top_p: 0.9,
        max_tokens: 2000,
        return_images: false,
        return_related_questions: true,
        search_recency_filter: "month",
      }),
    });

    if (!perplexityResponse.ok) {
      const errorText = await perplexityResponse.text();
      console.error("Perplexity API error:", perplexityResponse.status, errorText);
      
      let errorMessage = "Failed to fetch search results";
      if (perplexityResponse.status === 401) {
        errorMessage = "Invalid API key. Please check configuration.";
      } else if (perplexityResponse.status === 429) {
        errorMessage = "Rate limit exceeded. Please try again later.";
      } else if (perplexityResponse.status === 400) {
        errorMessage = "Invalid request. Please check your query.";
      }
      
      return new Response(
        JSON.stringify({ error: errorMessage }),
        { status: perplexityResponse.status, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    let perplexityData;
    try {
      perplexityData = await perplexityResponse.json();
    } catch (e) {
      console.error("Failed to parse Perplexity response:", e);
      return new Response(
        JSON.stringify({ error: "Invalid response from Perplexity API" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const rawContent = perplexityData.choices?.[0]?.message?.content;
    const citations = perplexityData.citations || [];
    const relatedQuestions = perplexityData.related_questions || [];

    if (!rawContent) {
      console.error("No content in Perplexity response:", perplexityData);
      return new Response(
        JSON.stringify({ error: "No search results generated. Please try a different query." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Step 2: Format the content using Gemini API
    let formattedContent = rawContent;
    
    if (GEMINI_API_KEY) {
      try {
        console.log("Formatting content with Gemini API...");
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
                content: `You are an expert market research assistant. Format the provided research content into a clear, well-structured analysis.

Format requirements:
- Use clear section headers with markdown (##)
- **Bold** important statistics, numbers, and key points
- Use bullet points for lists
- Include data points, percentages, growth rates prominently
- Organize into logical sections: Overview, Key Statistics, Market Trends, Sentiment Analysis, Risk Factors, Actionable Insights
- Make it easy to scan and read
- Preserve all factual information and numbers
- Use professional but accessible language suitable for students learning stock analysis`
              },
              {
                role: "user",
                content: `Format this research content about "${query}" into a well-structured analysis:\n\n${rawContent}`
              }
            ],
            temperature: 0.3,
            max_tokens: 2500,
          }),
        });

        if (geminiResponse.ok) {
          const geminiData = await geminiResponse.json();
          const formatted = geminiData.choices?.[0]?.message?.content;
          if (formatted && formatted.trim().length > 0) {
            formattedContent = formatted;
            console.log("Content formatted successfully with Gemini");
          } else {
            console.log("Gemini returned empty content, using Perplexity response");
          }
        } else {
          console.log("Gemini formatting failed, using Perplexity response directly");
        }
      } catch (e) {
        console.error("Error formatting with Gemini:", e);
        // Continue with raw content if Gemini fails
      }
    } else {
      console.log("Gemini API key not provided, using Perplexity response directly");
    }

    console.log("Comet search completed successfully");

    return new Response(
      JSON.stringify({ 
        searchResult: formattedContent,
        citations,
        relatedQuestions
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Error in comet-search function:", error);
    console.error("Error stack:", error instanceof Error ? error.stack : "No stack trace");
    console.error("Error details:", JSON.stringify(error, Object.getOwnPropertyNames(error)));
    
    const errorMessage = error instanceof Error 
      ? error.message 
      : typeof error === 'string' 
        ? error 
        : "Unknown error occurred";
    
    return new Response(
      JSON.stringify({ 
        error: errorMessage,
        details: error instanceof Error ? error.stack : undefined,
        hint: "Check Supabase function logs for more details"
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
