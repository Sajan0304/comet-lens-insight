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

    const { query, apiKey } = body;
    
    if (!query || typeof query !== 'string' || query.trim().length === 0) {
      return new Response(
        JSON.stringify({ error: "Query is required and must be a non-empty string." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("Market analysis query:", query);

    // Get API key from request body or environment variable
    const GEMINI_API_KEY = apiKey || Deno.env.get("GEMINI_API_KEY");
    if (!GEMINI_API_KEY) {
      console.error("GEMINI_API_KEY is not configured");
      return new Response(
        JSON.stringify({ 
          error: "API key not configured. Please provide GEMINI_API_KEY in request or set it as an environment variable.",
          hint: "Set GEMINI_API_KEY in .env file or Supabase Edge Functions settings"
        }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Try multiple model names as fallback
    const modelNames = [
      "google/gemini-2.5-flash",
      "gemini-2.0-flash-exp",
      "gemini-1.5-flash",
      "google/gemini-2.0-flash-exp"
    ];

    let response;
    let lastError;
    let modelUsed;

    // Try each model name until one works
    for (const modelName of modelNames) {
      try {
        console.log(`Trying model: ${modelName}`);
        modelUsed = modelName;
        
        response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${GEMINI_API_KEY}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: modelName,
            messages: [
              {
                role: "system",
                content: `You are CometLens, an expert AI market intelligence assistant. Provide concise, accurate market analysis with:
- Key insights and trends
- Sentiment analysis (positive/negative/neutral)
- Risk factors
- Actionable takeaways
Keep responses under 200 words unless more detail is requested.`
              },
              {
                role: "user",
                content: query
              }
            ],
            stream: false,
          }),
        });

        if (response.ok) {
          console.log(`Successfully used model: ${modelName}`);
          break;
        } else {
          const errorText = await response.text();
          console.warn(`Model ${modelName} failed with status ${response.status}:`, errorText);
          lastError = { status: response.status, text: errorText };
          
          // If it's a 400 (bad request), try next model
          // If it's 401 (unauthorized), 402 (payment), or 429 (rate limit), return immediately
          if (response.status === 401 || response.status === 402 || response.status === 429) {
            break;
          }
        }
      } catch (fetchError) {
        console.error(`Error fetching with model ${modelName}:`, fetchError);
        lastError = { error: fetchError instanceof Error ? fetchError.message : String(fetchError) };
        // Continue to next model
      }
    }

    if (!response || !response.ok) {
      const errorText = lastError?.text || lastError?.error || "Unknown error";
      console.error("AI gateway error after trying all models:", lastError);
      
      if (lastError?.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limits exceeded. Please try again later." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (lastError?.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI credits exhausted. Please add funds to continue." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (lastError?.status === 401) {
        return new Response(
          JSON.stringify({ error: "Invalid API key. Please check your GEMINI_API_KEY configuration." }),
          { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      
      return new Response(
        JSON.stringify({ 
          error: `AI gateway error: ${lastError?.status || 'Unknown'}`,
          details: errorText,
          hint: "Check Supabase function logs for more details. Tried models: " + modelNames.join(", ")
        }),
        { status: lastError?.status || 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    let data;
    try {
      data = await response.json();
    } catch (e) {
      console.error("Failed to parse response:", e);
      return new Response(
        JSON.stringify({ error: "Invalid response from AI service" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const analysis = data.choices?.[0]?.message?.content;

    if (!analysis) {
      console.error("No analysis in response:", data);
      return new Response(
        JSON.stringify({ error: "No analysis generated. Please try a different query." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("Analysis generated successfully");

    return new Response(
      JSON.stringify({ analysis }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (error) {
    console.error("Error in market-analysis function:", error);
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
