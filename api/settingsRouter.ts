import { z } from "zod";
import fetch from "node-fetch";
import { createRouter, publicQuery } from "./middleware";
import { getSetting, setSetting, deleteSetting } from "./queries/settings";

interface GroqModelsResponse {
  data?: Array<{
    id: string;
  }>;
  error?: {
    message: string;
    type?: string;
  };
}

export const settingsRouter = createRouter({
  // Get a setting value
  get: publicQuery
    .input(z.object({ key: z.string() }))
    .query(async ({ input }) => {
      const setting = await getSetting(input.key);
      return setting?.value || null;
    }),

  // Set a setting value
  set: publicQuery
    .input(z.object({ key: z.string(), value: z.string() }))
    .mutation(async ({ input }) => {
      return setSetting(input.key, input.value);
    }),

  // Delete a setting
  delete: publicQuery
    .input(z.object({ key: z.string() }))
    .mutation(async ({ input }) => {
      return deleteSetting(input.key);
    }),

  // Validate Groq API key
  validateGroqKey: publicQuery
    .input(z.object({ apiKey: z.string() }))
    .mutation(async ({ input }) => {
      try {
        const response = await fetch("https://api.groq.com/openai/v1/models", {
          headers: {
            Authorization: `Bearer ${input.apiKey}`,
          },
        });

        const data = (await response.json()) as GroqModelsResponse;

        if (response.ok) {
          return { valid: true, message: "API key is valid", models: data.data?.length || 0 };
        } else {
          return {
            valid: false,
            message: data.error?.message || `Invalid API key (HTTP ${response.status})`,
          };
        }
      } catch (error: any) {
        console.error("[Groq Validate Error]", error);
        return { valid: false, message: `Failed to validate: ${error.message}` };
      }
    }),
});
