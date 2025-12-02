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
      status: 204,
      headers: corsHeaders 
    });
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

    const { action, topic, subtopic, conceptIndex, previousConcepts, concept, conceptTitle, confusionCount, concepts, mistakes, perplexityApiKey, geminiApiKey } = body;

    // Get API key from environment variable
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      return new Response(
        JSON.stringify({
          error: "API key not configured. Please set LOVABLE_API_KEY as an environment variable.",
        }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Initialize session - generate introduction and subtopics
    if (action === "initialize") {
      if (!topic) {
        return new Response(
          JSON.stringify({ error: "Topic is required." }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const PERPLEXITY_API_KEY = perplexityApiKey || Deno.env.get("PERPLEXITY_API_KEY");
      const GEMINI_API_KEY = geminiApiKey || Deno.env.get("GEMINI_API_KEY") || Deno.env.get("LOVABLE_API_KEY");

      if (!PERPLEXITY_API_KEY) {
        return new Response(
          JSON.stringify({ error: "Perplexity API key is required for content generation." }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      if (!GEMINI_API_KEY) {
        return new Response(
          JSON.stringify({ error: "Gemini API key is required for formatting." }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Step 1: Fetch comprehensive research from Perplexity (Comet API)
      // This provides real-time data, examples, and current market context
      console.log("Fetching comprehensive research from Perplexity for topic:", topic);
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
              content: "You are a comprehensive educational content researcher specializing in stock market analysis. Provide detailed, factual information with real-world examples, current market data, practical applications, and learning resources. Include statistics, trends, and recent developments."
            },
            {
              role: "user",
              content: `Provide comprehensive research about "${topic}" in stock market analysis for students learning the topic. Include:

1. **Introduction**: Engaging overview (2-3 sentences) explaining why this topic matters
2. **Key Subtopics**: List 5-7 essential concepts/subtopics that should be covered, with brief descriptions
3. **Real-World Examples**: Current examples from actual stocks or market events
4. **Practical Applications**: How this knowledge is used in real trading/analysis
5. **Current Market Context**: Recent trends, statistics, or developments related to this topic
6. **Common Misconceptions**: What beginners often get wrong
7. **Learning Resources**: Key points students should focus on

Format with clear sections and include specific examples, numbers, and data where relevant.`
            }
          ],
          temperature: 0.3,
          top_p: 0.9,
          max_tokens: 2500,
          return_images: false,
          return_related_questions: true,
          search_recency_filter: "month",
        }),
      });

      if (!perplexityResponse.ok) {
        const errorText = await perplexityResponse.text();
        throw new Error(`Perplexity API error: ${perplexityResponse.status} - ${errorText}`);
      }

      const perplexityData = await perplexityResponse.json();
      const rawContent = perplexityData.choices?.[0]?.message?.content || "";
      const citations = perplexityData.citations || [];
      const relatedQuestions = perplexityData.related_questions || [];
      
      console.log(`Perplexity research complete: ${rawContent.length} chars, ${citations.length} citations, ${relatedQuestions.length} related questions`);

      // Step 2: Use Gemini to structure the research into educational format
      // Gemini excels at educational formatting, creating learning paths, and making content beginner-friendly
      const prompt = `You are an expert educational content designer. Based on this comprehensive research about "${topic}" from real-time sources:

${rawContent}

${citations.length > 0 ? `\nSources/Citations: ${citations.slice(0, 5).join(', ')}` : ''}

Transform this research into a structured learning course. You MUST return ONLY valid JSON (no markdown, no code blocks, no extra text) in this EXACT format:
{
  "introduction": "Engaging introduction (2-3 sentences) that explains why ${topic} matters in stock analysis, using insights from the research",
  "subtopics": [
    {
      "title": "Subtopic 1 title (clear and specific)",
      "description": "What students will learn in this section, including practical applications"
    },
    {
      "title": "Subtopic 2 title",
      "description": "Description with real-world relevance"
    },
    {
      "title": "Subtopic 3 title",
      "description": "Description"
    },
    {
      "title": "Subtopic 4 title",
      "description": "Description"
    },
    {
      "title": "Subtopic 5 title",
      "description": "Description"
    },
    {
      "title": "Subtopic 6 title",
      "description": "Description"
    }
  ],
  "conclusion": "Brief summary (2-3 sentences) tying together key learnings and their practical importance"
}

CRITICAL REQUIREMENTS:
- Return EXACTLY 5-7 subtopics (minimum 5, maximum 7)
- Each subtopic MUST have both "title" and "description" fields
- Titles must be clear, specific, and directly related to ${topic}
- Descriptions should explain what students will learn and why it matters
- Use insights from the research to make descriptions relevant and practical
- Introduction should be engaging and explain the importance of ${topic}
- Conclusion should summarize key takeaways
- Return ONLY the JSON object, nothing else
- No markdown formatting, no code blocks, no explanatory text`;

      // Try multiple model names as fallback
      const modelNames = [
        "google/gemini-2.5-flash",
        "gemini-2.0-flash-exp",
        "gemini-1.5-flash",
        "google/gemini-2.0-flash-exp"
      ];

      let response;
      let data;
      let responseText = "";
      let lastError;
      let modelUsed;

      // Try each model name until one works
      for (const modelName of modelNames) {
        try {
          console.log(`Trying model: ${modelName} for initialization`);
          modelUsed = modelName;
          
          response = await fetch(
            "https://ai.gateway.lovable.dev/v1/chat/completions",
            {
              method: "POST",
              headers: { 
                "Content-Type": "application/json",
                "Authorization": `Bearer ${GEMINI_API_KEY}`,
              },
              body: JSON.stringify({
                model: modelName,
                messages: [
                  {
                    role: "system",
                    content: "You are a JSON-only response generator. You MUST return ONLY valid JSON without any markdown code blocks, without any explanatory text, without any comments. Return pure JSON that can be directly parsed by JSON.parse()."
                  },
                  {
                    role: "user",
                    content: prompt
                  }
                ],
                temperature: 0.3,
                max_tokens: 1000,
              }),
            }
          );

          if (response.ok) {
            data = await response.json();
            responseText = data.choices?.[0]?.message?.content || "";
            if (responseText && responseText.trim().length > 0) {
              console.log(`Successfully used model: ${modelName}`);
              break;
            } else {
              console.warn(`Model ${modelName} returned empty content`);
            }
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

      if (!response || !response.ok || !responseText || responseText.trim().length === 0) {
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
            error: "Empty response from AI. Please try again.",
            details: `AI gateway error: ${lastError?.status || 'Unknown'}. ${errorText}`,
            hint: "Check Supabase function logs for more details. Tried models: " + modelNames.join(", ")
          }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      console.log("Gemini response text:", responseText);

      let sessionData: any = null;

      try {
        // Try to extract JSON from markdown code blocks first
        let jsonText = responseText.trim();
        
        // Remove markdown code blocks if present
        const jsonMatch = jsonText.match(/```json\n([\s\S]*?)\n```/) || 
                         jsonText.match(/```\n([\s\S]*?)\n```/) ||
                         jsonText.match(/```([\s\S]*?)```/);
        
        if (jsonMatch) {
          jsonText = jsonMatch[1].trim();
        }
        
        // Try to find JSON object in the text
        const jsonObjectMatch = jsonText.match(/\{[\s\S]*\}/);
        if (jsonObjectMatch) {
          jsonText = jsonObjectMatch[0];
        }
        
        sessionData = JSON.parse(jsonText);
        
        // Validate required fields
        if (!sessionData || typeof sessionData !== 'object') {
          throw new Error("Invalid JSON structure");
        }

        if (!sessionData.introduction || typeof sessionData.introduction !== 'string') {
          throw new Error("Missing or invalid introduction field");
        }
        
        if (!Array.isArray(sessionData.subtopics) || sessionData.subtopics.length === 0) {
          // Try to extract subtopics from Perplexity raw content as backup
          console.log("No subtopics in JSON, trying to extract from Perplexity content");
          
          // Use Gemini to extract subtopics from raw content
          try {
            const extractionPrompt = `Extract 5-7 key subtopics from this content about "${topic}":

${rawContent}

Return ONLY valid JSON:
{
  "subtopics": [
    {"title": "Subtopic 1", "description": "Description 1"},
    {"title": "Subtopic 2", "description": "Description 2"}
  ]
}`;

            // Try multiple models for extraction
            let extractionText = "";
            let extractionSuccess = false;
            
            for (const modelName of modelNames) {
              try {
                console.log(`Trying model ${modelName} for subtopic extraction`);
                const extractionResponse = await fetch(
                  "https://ai.gateway.lovable.dev/v1/chat/completions",
                  {
                    method: "POST",
                    headers: { 
                      "Content-Type": "application/json",
                      "Authorization": `Bearer ${GEMINI_API_KEY}`,
                    },
                    body: JSON.stringify({
                      model: modelName,
                      messages: [
                        {
                          role: "system",
                          content: "Return ONLY valid JSON, no markdown, no code blocks."
                        },
                        {
                          role: "user",
                          content: extractionPrompt
                        }
                      ],
                      temperature: 0.3,
                      max_tokens: 800,
                    }),
                  }
                );

                if (extractionResponse.ok) {
                  const extractionData = await extractionResponse.json();
                  extractionText = extractionData.choices?.[0]?.message?.content || "";
                  if (extractionText && extractionText.trim().length > 0) {
                    extractionSuccess = true;
                    console.log(`Successfully extracted subtopics using model ${modelName}`);
                    break;
                  }
                } else if (extractionResponse.status === 401 || extractionResponse.status === 402 || extractionResponse.status === 429) {
                  // Don't retry for auth/payment/rate limit errors
                  break;
                }
              } catch (e) {
                console.warn(`Extraction failed with model ${modelName}:`, e);
                // Continue to next model
              }
            }

            if (extractionSuccess && extractionText) {
              
              // Parse extraction response
              let extractionJson = extractionText.trim();
              const extractionMatch = extractionJson.match(/\{[\s\S]*\}/);
              if (extractionMatch) {
                extractionJson = extractionMatch[0];
              }
              
              const extracted = JSON.parse(extractionJson);
              if (Array.isArray(extracted.subtopics) && extracted.subtopics.length >= 3) {
                sessionData.subtopics = extracted.subtopics;
                console.log("Successfully extracted subtopics from raw content");
              } else {
                throw new Error("Extracted subtopics array is invalid or too short");
              }
            } else {
              throw new Error("Failed to extract subtopics from raw content");
            }
          } catch (extractionError) {
            console.error("Subtopic extraction failed:", extractionError);
            throw new Error(`Failed to extract subtopics: ${extractionError instanceof Error ? extractionError.message : 'Unknown error'}`);
          }
        }
        
        // Normalize subtopics - handle both string and object formats
        sessionData.subtopics = sessionData.subtopics.map((subtopic: any, index: number) => {
          if (typeof subtopic === 'string') {
            throw new Error(`Subtopic at index ${index} is a string but should be an object with title and description`);
          }
          if (!subtopic.title || typeof subtopic.title !== 'string') {
            throw new Error(`Invalid subtopic at index ${index}: missing or invalid title field`);
          }
          if (!subtopic.description || typeof subtopic.description !== 'string') {
            throw new Error(`Invalid subtopic at index ${index}: missing or invalid description field`);
          }
          return {
            title: subtopic.title.trim(),
            description: subtopic.description.trim()
          };
        });
        
        // Ensure conclusion exists
        if (!sessionData.conclusion || typeof sessionData.conclusion !== 'string' || sessionData.conclusion.trim().length === 0) {
          throw new Error("Missing or empty conclusion field");
        }
        
      } catch (e) {
        console.error("Error parsing initialization data:", e);
        console.error("Response text:", responseText);
        console.error("Raw content:", rawContent);
        
        return new Response(
          JSON.stringify({ 
            error: "Failed to parse subtopics from AI response",
            details: e instanceof Error ? e.message : "Unknown parsing error",
            debug: {
              responseLength: responseText.length,
              hasJsonMatch: /\{[\s\S]*\}/.test(responseText),
              rawContentLength: rawContent.length
            }
          }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Final validation
      if (!sessionData || !Array.isArray(sessionData.subtopics) || sessionData.subtopics.length === 0) {
        console.error("Critical: No subtopics after parsing");
        console.error("SessionData:", JSON.stringify(sessionData, null, 2));
        console.error("Response text:", responseText.substring(0, 500));
        return new Response(
          JSON.stringify({ 
            error: "Failed to generate subtopics. Please try again.",
            details: `Subtopics array is empty after parsing. Response length: ${responseText.length}, Has JSON: ${/\{[\s\S]*\}/.test(responseText)}`,
            hint: "The AI may have returned an invalid format. Check Supabase logs for the full response."
          }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      console.log("Successfully parsed sessionData:", {
        introduction: sessionData.introduction.substring(0, 50) + "...",
        subtopicsCount: sessionData.subtopics.length,
        subtopics: sessionData.subtopics.map((s: any) => s.title)
      });

      return new Response(
        JSON.stringify({
          topic,
          introduction: sessionData.introduction.trim(),
          subtopics: sessionData.subtopics,
          conclusion: sessionData.conclusion.trim(),
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get concept - generate a concept to teach
    if (action === "get-concept") {
      if (!topic || conceptIndex === undefined) {
        return new Response(
          JSON.stringify({ error: "Topic and conceptIndex are required." }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const PERPLEXITY_API_KEY = perplexityApiKey || Deno.env.get("PERPLEXITY_API_KEY");
      const GEMINI_API_KEY = geminiApiKey || Deno.env.get("GEMINI_API_KEY") || Deno.env.get("LOVABLE_API_KEY");

      if (!PERPLEXITY_API_KEY) {
        return new Response(
          JSON.stringify({ error: "Perplexity API key is required for content generation." }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      if (!GEMINI_API_KEY) {
        return new Response(
          JSON.stringify({ error: "Gemini API key is required for formatting." }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const previousContext = previousConcepts && previousConcepts.length > 0
        ? `Previously covered: ${previousConcepts.join(", ")}. `
        : "";

      // Step 1: Fetch comprehensive research from Perplexity (Comet API)
      // Get real-time examples, current market data, and practical applications
      console.log("Fetching comprehensive research from Perplexity for subtopic:", subtopic || topic);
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
              content: "You are a comprehensive educational content researcher specializing in stock market analysis. Provide detailed, factual information with real-world examples, current market data, statistics, and practical applications. Include specific stock examples, recent market events, and actionable insights."
            },
            {
              role: "user",
              content: `Provide comprehensive research about "${subtopic || topic}" in stock market analysis for students learning this concept. Include:

1. **Detailed Explanation**: What ${subtopic || topic} is and how it works
2. **Key Principles**: Core concepts and rules students need to understand
3. **Real-World Examples**: Specific examples from actual stocks (use real ticker symbols like AAPL, TSLA, etc.)
4. **Current Market Data**: Recent statistics, trends, or market events related to this concept
5. **Practical Applications**: How traders and analysts actually use this knowledge
6. **Common Mistakes**: What beginners often misunderstand
7. **Visual/Conceptual Aids**: Analogies or comparisons that help understanding

${previousContext}Focus on making this practical and relevant for beginners learning stock analysis. Include specific numbers, percentages, and real stock examples where possible.`
            }
          ],
          temperature: 0.3,
          top_p: 0.9,
          max_tokens: 2500,
          return_images: false,
          return_related_questions: true,
          search_recency_filter: "month",
        }),
      });

      if (!perplexityResponse.ok) {
        const errorText = await perplexityResponse.text();
        throw new Error(`Perplexity API error: ${perplexityResponse.status} - ${errorText}`);
      }

      const perplexityData = await perplexityResponse.json();
      const rawContent = perplexityData.choices?.[0]?.message?.content || "";
      const citations = perplexityData.citations || [];
      
      console.log(`Perplexity research for concept: ${rawContent.length} chars, ${citations.length} citations`);

      // Step 2: Use Gemini to transform research into beginner-friendly educational content
      // Gemini excels at simplifying complex concepts, creating analogies, and structuring learning content
      const prompt = `You are an expert educational content creator. Transform this comprehensive research about "${subtopic || topic}" into a clear, beginner-friendly lesson:

${rawContent}

${citations.length > 0 ? `\nSources: ${citations.slice(0, 3).join(', ')}` : ''}

Generate a structured lesson that makes this concept easy to understand. Return a JSON object with this EXACT structure:
{
  "title": "Clear lesson title that matches or expands on: ${subtopic || topic}",
  "explanation": "Clear, beginner-friendly explanation (2-3 paragraphs). Use simple language, analogies, and step-by-step breakdowns. Reference real examples from the research when available.",
  "keyPoints": ["Key point 1 (one sentence)", "Key point 2", "Key point 3", "Key point 4"],
  "examples": ["Real-world example 1 (specific and practical)", "Real-world example 2"]
}

Requirements:
- Make it simple and accessible for beginners
- Use analogies and comparisons to explain complex ideas
- Include specific examples from the research (stock names, numbers, etc.)
- Focus on practical applications students can relate to
- Break down complex concepts into digestible parts
- Connect everything to stock market/analysis context
- Title should be clear and match the subtopic: ${subtopic || topic}
- Explanation should be 2-3 paragraphs, conversational and easy to follow
- Key points should be concise, actionable insights
- Examples should be specific and practical

Return ONLY valid JSON, no markdown, no code blocks, no explanatory text.`;

      const response = await fetch(
        "https://ai.gateway.lovable.dev/v1/chat/completions",
        {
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
                content: "You are a helpful assistant that generates educational content. Always return ONLY valid JSON, no markdown formatting, no code blocks, no explanatory text."
              },
              {
                role: "user",
                content: prompt
              }
            ],
            temperature: 0.7,
            max_tokens: 1000,
          }),
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Gemini API error: ${response.status} - ${errorText}`);
      }

      const data = await response.json();
      const responseText = data.choices?.[0]?.message?.content || "{}";

      // Try to parse JSON from response
      let conceptData;
      try {
        // Extract JSON from markdown code blocks if present
        const jsonMatch = responseText.match(/```json\n([\s\S]*?)\n```/) || responseText.match(/```\n([\s\S]*?)\n```/);
        conceptData = JSON.parse(jsonMatch ? jsonMatch[1] : responseText);
      } catch (e) {
        console.error("Error parsing concept data:", e, "Response:", responseText);
        throw new Error(`Failed to parse concept data: ${e instanceof Error ? e.message : 'Unknown error'}`);
      }

      return new Response(
        JSON.stringify(conceptData),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Generate MCQ
    if (action === "generate-mcq") {
      if (!concept || !conceptTitle) {
        return new Response(
          JSON.stringify({ error: "Concept and conceptTitle are required." }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const PERPLEXITY_API_KEY = perplexityApiKey || Deno.env.get("PERPLEXITY_API_KEY");
      const GEMINI_API_KEY = geminiApiKey || Deno.env.get("GEMINI_API_KEY") || Deno.env.get("LOVABLE_API_KEY");

      if (!GEMINI_API_KEY) {
        return new Response(
          JSON.stringify({ error: "Gemini API key is required for quiz generation." }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Step 1: Fetch comprehensive context from Perplexity (Comet API)
      // Get real-world scenarios, common mistakes, and practical applications for better quiz questions
      let additionalContext = "";
      if (PERPLEXITY_API_KEY) {
        try {
          console.log("Fetching comprehensive context from Perplexity for MCQ:", conceptTitle);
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
                  content: "You are an educational content expert specializing in stock market analysis. Provide key facts, common misconceptions, real-world scenarios, and practical applications that help test understanding."
                },
                {
                  role: "user",
                  content: `For the concept "${conceptTitle}" in stock market analysis, provide:

1. **Key Facts**: Essential information students must understand
2. **Common Misconceptions**: What beginners often get wrong (these make good wrong answer options)
3. **Real-World Scenarios**: Practical situations where this concept applies
4. **Critical Thinking Points**: What distinguishes correct understanding from common mistakes

Focus on information that would help create a meaningful quiz question that tests true understanding, not just memorization. Include specific examples if relevant.`
                }
              ],
              temperature: 0.3,
              top_p: 0.9,
              max_tokens: 800,
              return_images: false,
              search_recency_filter: "month",
            }),
          });

          if (perplexityResponse.ok) {
            const perplexityData = await perplexityResponse.json();
            additionalContext = perplexityData.choices?.[0]?.message?.content || "";
            console.log(`Perplexity context for MCQ: ${additionalContext.length} chars`);
          }
        } catch (e) {
          console.log("Perplexity context fetch failed, continuing without it:", e);
        }
      }

      // Step 2: Use Gemini to generate educational MCQ
      // Gemini excels at creating well-structured quiz questions with good distractors
      const prompt = `You are an expert educational quiz creator. Create a multiple-choice question to test understanding of "${conceptTitle}".

**Concept Explanation:**
${concept}

${additionalContext ? `\n**Additional Context (common mistakes, real-world scenarios, key facts):**\n${additionalContext}\n` : ''}

Generate ONE high-quality multiple choice question that:
- Tests true understanding, not just memorization
- Uses realistic scenarios or practical applications when possible
- Has one clearly correct answer
- Has 3 plausible but incorrect distractors (based on common misconceptions if available)
- Is appropriate for beginners learning stock market analysis

Return ONLY valid JSON in this EXACT format (no markdown, no code blocks, no extra text):
{
  "question": "Clear, specific question that tests understanding (can include a scenario or example)",
  "options": ["Option 1 (correct answer)", "Option 2 (plausible distractor)", "Option 3 (plausible distractor)", "Option 4 (plausible distractor)"],
  "correctAnswer": 0,
  "explanation": "Clear explanation of why the correct answer is right, and why other options are wrong (2-3 sentences)"
}

Requirements:
- Question should be clear and test understanding of "${conceptTitle}"
- Use the additional context to create realistic distractors based on common mistakes
- correctAnswer must be 0, 1, 2, or 3 (the index of the correct option)
- All 4 options should be plausible to someone who doesn't fully understand
- Explanation should help students learn from the question
- Make it practical and relevant to stock market analysis`;

      const response = await fetch(
        "https://ai.gateway.lovable.dev/v1/chat/completions",
        {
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
                content: "You are a helpful assistant that generates educational quizzes. Always return ONLY valid JSON, no markdown formatting, no code blocks, no explanatory text."
              },
              {
                role: "user",
                content: prompt
              }
            ],
            temperature: 0.7,
            max_tokens: 500,
          }),
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Gemini API error: ${response.status} - ${errorText}`);
      }

      const data = await response.json();
      const responseText = data.choices?.[0]?.message?.content || "{}";

      let mcqData;
      let parseError = null;
      
      try {
        // Try to extract JSON from markdown code blocks first
        let jsonText = responseText.trim();
        
        // Remove markdown code blocks if present
        const jsonMatch = jsonText.match(/```json\n([\s\S]*?)\n```/) || 
                         jsonText.match(/```\n([\s\S]*?)\n```/) ||
                         jsonText.match(/```([\s\S]*?)```/);
        
        if (jsonMatch) {
          jsonText = jsonMatch[1].trim();
        }
        
        // Try to find JSON object in the text
        const jsonObjectMatch = jsonText.match(/\{[\s\S]*\}/);
        if (jsonObjectMatch) {
          jsonText = jsonObjectMatch[0];
        }
        
        mcqData = JSON.parse(jsonText);
        
        // Validate the structure
        if (!mcqData || typeof mcqData !== 'object') {
          throw new Error("Parsed data is not an object");
        }
        
        if (!mcqData.question || typeof mcqData.question !== 'string') {
          throw new Error("Missing or invalid question field");
        }
        
        if (!Array.isArray(mcqData.options)) {
          throw new Error("Options is not an array");
        }
        
        if (mcqData.options.length !== 4) {
          throw new Error(`Expected 4 options, got ${mcqData.options.length}`);
        }
        
        // Ensure correctAnswer is a valid number between 0-3
        mcqData.correctAnswer = parseInt(mcqData.correctAnswer);
        if (isNaN(mcqData.correctAnswer) || mcqData.correctAnswer < 0 || mcqData.correctAnswer > 3) {
          throw new Error(`Invalid correctAnswer: ${mcqData.correctAnswer}. Must be 0, 1, 2, or 3`);
        }
        
        // Ensure explanation exists
        if (!mcqData.explanation || typeof mcqData.explanation !== 'string' || mcqData.explanation.trim().length === 0) {
          throw new Error("Missing or empty explanation field");
        }
        
        // Ensure all options are strings and not empty
        mcqData.options = mcqData.options.map((opt: any, idx: number) => {
          if (typeof opt !== 'string' || opt.trim().length === 0) {
            throw new Error(`Invalid option at index ${idx}: must be a non-empty string`);
          }
          return opt.trim();
        });
        
      } catch (e) {
        parseError = e;
        console.error("Error parsing MCQ:", e, "Response:", responseText);
      }
      
      // Throw error if parsing failed - no fallbacks
      if (parseError || !mcqData || !mcqData.question) {
        throw new Error(`Failed to generate MCQ: ${parseError instanceof Error ? parseError.message : 'Invalid MCQ structure'}`);
      }
      
      // Final validation
      if (!mcqData.question || !Array.isArray(mcqData.options) || mcqData.options.length !== 4) {
        throw new Error("Invalid MCQ structure: missing question or invalid options array");
      }

      return new Response(
        JSON.stringify(mcqData),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Alternative explanation
    if (action === "alternative-explanation") {
      if (!concept || !conceptTitle) {
        return new Response(
          JSON.stringify({ error: "Concept and conceptTitle are required." }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const explanationType = confusionCount === 1
        ? "examples and analogies"
        : confusionCount === 2
        ? "simpler language with step-by-step breakdown"
        : "visual description and comparison";

      const prompt = `The student is confused about "${conceptTitle}". Re-explain using ${explanationType}.

Original explanation:
${concept}

Provide a simpler, alternative explanation that:
- Uses ${explanationType}
- Is easier to understand
- Relates to stock market context
- Helps clarify the concept

Return ONLY the explanation text, no formatting.`;

      const response = await fetch(
        "https://ai.gateway.lovable.dev/v1/chat/completions",
        {
          method: "POST",
          headers: { 
            "Content-Type": "application/json",
            "Authorization": `Bearer ${LOVABLE_API_KEY}`,
          },
          body: JSON.stringify({
            model: "google/gemini-2.5-flash",
            messages: [
              {
                role: "user",
                content: prompt
              }
            ],
            temperature: 0.8,
            max_tokens: 600,
          }),
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Gemini API error: ${response.status} - ${errorText}`);
      }

      const data = await response.json();
      const explanation = data.choices?.[0]?.message?.content;

      if (!explanation || typeof explanation !== 'string' || explanation.trim().length === 0) {
        throw new Error("Empty or invalid explanation received from AI");
      }

      return new Response(
        JSON.stringify({ explanation: explanation.trim() }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Generate review
    if (action === "generate-review") {
      if (!concepts || concepts.length === 0) {
        return new Response(
          JSON.stringify({ error: "Concepts array is required." }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const conceptsText = concepts.map((c: any, idx: number) => 
        `${idx + 1}. ${c.title}: ${c.explanation.substring(0, 200)}...`
      ).join("\n\n");

      const mistakesText = mistakes && mistakes.length > 0
        ? `\n\nAreas the student struggled with: ${mistakes.join(", ")}`
        : "";

      const prompt = `Review the concepts the student has learned:

${conceptsText}${mistakesText}

Generate a review summary. Return JSON:
{
  "summary": "Brief summary of what was covered (2-3 paragraphs)",
  "keyPoints": ["key point 1", "key point 2", "key point 3"],
  "mistakes": ["area to review 1", "area to review 2"]
}

Make it:
- Encouraging and positive
- Highlight key learnings
- Address areas needing review
- Motivate continued learning`;

      const response = await fetch(
        "https://ai.gateway.lovable.dev/v1/chat/completions",
        {
          method: "POST",
          headers: { 
            "Content-Type": "application/json",
            "Authorization": `Bearer ${LOVABLE_API_KEY}`,
          },
          body: JSON.stringify({
            model: "google/gemini-2.5-flash",
            messages: [
              {
                role: "user",
                content: prompt
              }
            ],
            temperature: 0.7,
            max_tokens: 800,
          }),
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Gemini API error: ${response.status} - ${errorText}`);
      }

      const data = await response.json();
      const responseText = data.choices?.[0]?.message?.content || "{}";

      let reviewData;
      try {
        const jsonMatch = responseText.match(/```json\n([\s\S]*?)\n```/) || responseText.match(/```\n([\s\S]*?)\n```/);
        reviewData = JSON.parse(jsonMatch ? jsonMatch[1] : responseText);
        
        // Validate review data structure
        if (!reviewData || typeof reviewData !== 'object') {
          throw new Error("Invalid review data structure");
        }
        
        if (!reviewData.summary || typeof reviewData.summary !== 'string') {
          throw new Error("Missing or invalid summary field");
        }
        
        if (!Array.isArray(reviewData.keyPoints)) {
          reviewData.keyPoints = [];
        }
        
        if (!Array.isArray(reviewData.mistakes)) {
          reviewData.mistakes = mistakes || [];
        }
      } catch (e) {
        console.error("Error parsing review data:", e, "Response:", responseText);
        throw new Error(`Failed to parse review data: ${e instanceof Error ? e.message : 'Unknown error'}`);
      }

      return new Response(
        JSON.stringify(reviewData),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ error: "Invalid action. Supported actions: initialize, get-concept, generate-mcq, alternative-explanation, generate-review" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    console.error("Error:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

