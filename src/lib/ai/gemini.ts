
import "server-only";

import { GoogleGenAI } from "@google/genai";
import { z } from "zod";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const analysisSchema = z.object({
  project_summary: z.string(),
  problem_understanding: z.string(),
  proposed_scope: z.array(z.string()),
  suggested_features: z.array(z.string()),
  deliverables: z.array(z.string()),
  assumptions: z.array(z.string()),
  risks: z.array(z.string()),
  clarifying_questions: z.array(z.string()),
  recommendations: z.array(z.string()),
});

export type BriefAnalysis = z.infer<typeof analysisSchema>;

const responseJsonSchema = {
  type: "OBJECT",
  properties: {
    project_summary: { type: "STRING" },
    problem_understanding: { type: "STRING" },
    proposed_scope: {
      type: "ARRAY",
      items: { type: "STRING" },
    },
    suggested_features: {
      type: "ARRAY",
      items: { type: "STRING" },
    },
    deliverables: {
      type: "ARRAY",
      items: { type: "STRING" },
    },
    assumptions: {
      type: "ARRAY",
      items: { type: "STRING" },
    },
    risks: {
      type: "ARRAY",
      items: { type: "STRING" },
    },
    clarifying_questions: {
      type: "ARRAY",
      items: { type: "STRING" },
    },
    recommendations: {
      type: "ARRAY",
      items: { type: "STRING" },
    },
  },
  required: [
    "project_summary",
    "problem_understanding",
    "proposed_scope",
    "suggested_features",
    "deliverables",
    "assumptions",
    "risks",
    "clarifying_questions",
    "recommendations",
  ],
};

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getErrorStatus(error: unknown): number | null {
  if (
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    typeof error.status === "number"
  ) {
    return error.status;
  }

  return null;
}

function isRetryableError(error: unknown): boolean {
  const status = getErrorStatus(error);

  return (
    status === 429 ||
    status === 500 ||
    status === 502 ||
    status === 503 ||
    status === 504
  );
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return "Unknown Gemini API error.";
}

async function generateWithRetry(
  model: string,
  prompt: string
): Promise<string> {
  const maxAttempts = 3;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          temperature: 0.2,
          responseMimeType: "application/json",
          responseJsonSchema,
        },
      });

      if (!response.text) {
        throw new Error("Gemini returned an empty response.");
      }

      return response.text;
    } catch (error) {
      lastError = error;

      if (!isRetryableError(error) || attempt === maxAttempts) {
        throw error;
      }

      const delay = 1000 * Math.pow(2, attempt - 1);

      console.warn(
        `Gemini model ${model} temporarily unavailable. Retry ${attempt}/${maxAttempts - 1} in ${delay}ms.`
      );

      await sleep(delay);
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Gemini analysis failed.");
}

export async function generateBriefAnalysis(
  brief: Record<string, unknown>
): Promise<BriefAnalysis> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("Gemini API key is not configured.");
  }

  const prompt = `
You are an experienced software project analyst.

Analyze the following client project brief.

Generate a practical and professional project analysis.
Do not invent requirements that the client has not provided.
Clearly identify assumptions, risks and missing information.
Keep the recommendations realistic.

Return:
1. Project summary
2. Problem understanding
3. Proposed scope
4. Suggested features
5. Deliverables
6. Assumptions
7. Risks
8. Clarifying questions
9. Recommendations

Client Project Brief:
${JSON.stringify(brief, null, 2)}
`;

  const primaryModel =
    process.env.GEMINI_MODEL || "gemini-3.8-flash";

  const fallbackModel = process.env.GEMINI_FALLBACK_MODEL;

  const models = [
    ...new Set(
      [primaryModel, fallbackModel].filter(
        (model): model is string => Boolean(model?.trim())
      )
    ),
  ];

  let responseText: string | null = null;
  let lastError: unknown;

  for (const model of models) {
    try {
      responseText = await generateWithRetry(model, prompt);
      break;
    } catch (error) {
      lastError = error;

      console.error(`Gemini model ${model} failed:`, error);

      if (!isRetryableError(error)) {
        throw new Error(
          `Gemini analysis failed: ${getErrorMessage(error)}`
        );
      }

      if (model !== models[models.length - 1]) {
        console.warn(
          `Switching to configured fallback model after ${model} failed.`
        );
      }
    }
  }

  if (!responseText) {
    const status = getErrorStatus(lastError);

    if (status === 503) {
      throw new Error(
        "Gemini service is temporarily overloaded. Please try again after some time."
      );
    }

    if (status === 429) {
      throw new Error(
        "Gemini API rate limit reached. Please try again later."
      );
    }

    throw new Error(
      `Gemini analysis could not be generated: ${getErrorMessage(lastError)}`
    );
  }

  let parsedResponse: unknown;

  try {
    parsedResponse = JSON.parse(responseText);
  } catch {
    throw new Error("Gemini returned invalid JSON.");
  }

  return analysisSchema.parse(parsedResponse);
}
