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

    const { topic, content, questionCount = 5, apiKey } = body;
    
    if (!topic || !content) {
      return new Response(
        JSON.stringify({ error: "Topic and content are required." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log("Generating quiz for topic:", topic);

    // Get API key from request body or environment variable
    const GEMINI_API_KEY = apiKey || Deno.env.get("GEMINI_API_KEY");
    if (!GEMINI_API_KEY) {
      return new Response(
        JSON.stringify({ 
          error: "API key not configured. Please provide GEMINI_API_KEY in request or set it as an environment variable.",
          hint: "Set GEMINI_API_KEY in .env file or Supabase Edge Functions settings"
        }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const prompt = `You are a stock market education assistant. Create ${questionCount} multiple-choice quiz questions based on the following topic and content.

Topic: ${topic}

Content to base questions on:
${content}

Generate ${questionCount} questions in JSON format. Each question should have:
- question: The question text (for students learning stock market concepts)
- options: An array of exactly 4 options (strings)
- correctAnswer: The index (0-3) of the correct option
- explanation: A brief explanation of why the correct answer is correct

Return ONLY a valid JSON array in this exact format:
[
  {
    "question": "What does P/E ratio stand for?",
    "options": ["Price-to-Earnings", "Profit-to-Expense", "Performance-to-Equity", "Premium-to-Exchange"],
    "correctAnswer": 0,
    "explanation": "P/E ratio stands for Price-to-Earnings, showing how much investors pay per dollar of earnings."
  },
  ...
]

Make questions appropriate for students learning about stocks and financial markets.`;

    // Try multiple model names as fallback
    const modelNames = [
      "google/gemini-2.5-flash",
      "gemini-2.0-flash-exp",
      "gemini-1.5-flash",
      "google/gemini-2.0-flash-exp"
    ];

    let response;
    let data;
    let aiResponse = "";
    let lastError;

    // Try each model name until one works
    for (const modelName of modelNames) {
      try {
        console.log(`Trying model: ${modelName} for quiz`);
        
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
                content: "You are a helpful assistant that generates educational quizzes. Always return valid JSON only."
              },
              {
                role: "user",
                content: prompt
              }
            ],
            stream: false,
            temperature: 0.7,
          }),
        });

        if (response.ok) {
          data = await response.json();
          aiResponse = data.choices?.[0]?.message?.content || "";
          if (aiResponse && aiResponse.trim().length > 0) {
            console.log(`Successfully used model: ${modelName}`);
            break;
          } else {
            console.warn(`Model ${modelName} returned empty content`);
          }
        } else {
          const errorText = await response.text();
          console.warn(`Model ${modelName} failed with status ${response.status}:`, errorText);
          lastError = { status: response.status, text: errorText };
          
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

    if (!response || !response.ok || !aiResponse || aiResponse.trim().length === 0) {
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
          error: "Failed to generate quiz",
          details: `AI gateway error: ${lastError?.status || 'Unknown'}. ${errorText}`,
          hint: "Check Supabase function logs for more details. Tried models: " + modelNames.join(", ")
        }),
        { status: lastError?.status || 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Extract JSON from response (handle markdown code blocks)
    let jsonString = aiResponse.trim();
    if (jsonString.startsWith("```json")) {
      jsonString = jsonString.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    } else if (jsonString.startsWith("```")) {
      jsonString = jsonString.replace(/```\n?/g, "").trim();
    }

    let questions;
    try {
      questions = JSON.parse(jsonString);
    } catch (e) {
      console.error("Failed to parse quiz JSON:", e);
      return new Response(
        JSON.stringify({ error: "Failed to parse quiz data" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ questions, title: `Quiz: ${topic}` }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error in generate-quiz function:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

