import { z } from "zod";
import fetch from "node-fetch";
import { createRouter, publicQuery } from "./middleware";
import { getSetting } from "./queries/settings";

interface GroqChatResponse {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
  model?: string;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
  error?: {
    message: string;
    type?: string;
  };
}

const GROQ_API_BASE = "https://api.groq.com/openai/v1";

async function callGroqChat(
  apiKey: string,
  messages: Array<{ role: string; content: string }>,
  temperature = 0.7,
  maxTokens = 4096
): Promise<GroqChatResponse> {
  const response = await fetch(`${GROQ_API_BASE}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      messages,
      temperature,
      max_tokens: maxTokens,
    }),
  });

  const data = (await response.json()) as GroqChatResponse;

  if (!response.ok) {
    const errorMsg = data.error?.message || `HTTP ${response.status}: ${response.statusText}`;
    throw new Error(errorMsg);
  }

  return data;
}

export const groqRouter = createRouter({
  // Analyze broker data with Groq AI
  analyze: publicQuery
    .input(
      z.object({
        ticker: z.string(),
        data: z.string(),
        prompt: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      try {
        const apiKeySetting = await getSetting("groq_api_key");
        if (!apiKeySetting?.value) {
          throw new Error("Groq API key not configured. Please add your API key in Settings.");
        }

        const apiKey = apiKeySetting.value;

        const systemPrompt = `Kamu adalah analis saham profesional yang menganalisis data broker summary. 
Berikan analisis yang komprehensif dalam Bahasa Indonesia mengenai:
1. Top 10 Broker Buyer (akumulasi terbesar)
2. Top 10 Broker Seller (distribusi terbesar)  
3. Analisis sentimen pasar (bullish/bearish)
4. Rekomendasi berdasarkan data
5. Identifikasi broker-broker yang perlu diwaspadai

Format output dengan markdown yang rapi.`;

        const userPrompt = input.prompt || `Analisis data broker untuk saham ${input.ticker}:\n\n${input.data}\n\nBerikan analisis mendalam berdasarkan data di atas.`;

        const result = await callGroqChat(apiKey, [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ]);

        return {
          analysis: result.choices?.[0]?.message?.content || "No analysis generated",
          model: result.model,
          usage: result.usage,
        };
      } catch (error: any) {
        console.error("[Groq Analyze Error]", error);
        throw new Error(error.message || "Failed to analyze with Groq AI");
      }
    }),

  // Quick ask - general question to Groq
  ask: publicQuery
    .input(
      z.object({
        question: z.string(),
        context: z.string().optional(),
      })
    )
    .mutation(async ({ input }) => {
      try {
        const apiKeySetting = await getSetting("groq_api_key");
        if (!apiKeySetting?.value) {
          throw new Error("Groq API key not configured. Please add your API key in Settings.");
        }

        const apiKey = apiKeySetting.value;

        const messages: Array<{ role: string; content: string }> = [];
        if (input.context) {
          messages.push({
            role: "system",
            content: `Kamu adalah asisten analis saham profesional. Konteks: ${input.context}`,
          });
        }
        messages.push({ role: "user", content: input.question });

        const result = await callGroqChat(apiKey, messages);

        return {
          answer: result.choices?.[0]?.message?.content || "No response",
          model: result.model,
          usage: result.usage,
        };
      } catch (error: any) {
        console.error("[Groq Ask Error]", error);
        throw new Error(error.message || "Failed to get response from Groq AI");
      }
    }),
});
