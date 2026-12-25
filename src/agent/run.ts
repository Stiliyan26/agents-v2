import "dotenv/config";
import { generateText, type ModelMessage } from "ai";
import { openai } from "@ai-sdk/openai";
import { Laminar, getTracer } from "@lmnr-ai/lmnr";
import { SYSTEM_PROMPT  } from "./system/prompt.ts";
import type { AgentCallbacks } from "../types.ts";
import { tools } from "./tools/index.ts";
import { executeTool } from "./executeTools.ts";

const MODEL_NAME = 'gpt-5-mini';

Laminar.initialize({
    projectApiKey: process.env.LMNR_PROJECT_API_KEY
});

export const runAgent = async (
    userMessage: string,
    conversationHistory: ModelMessage[],
    callbacks: AgentCallbacks
): Promise<void> => {
    const { text, toolCalls } = await generateText({
        model: openai(MODEL_NAME),
        prompt: userMessage,
        system: SYSTEM_PROMPT,
        tools,
        experimental_telemetry: {
            isEnabled: true,
            tracer: getTracer(),
        },
    });
    
    // console.log(toolCalls);

    for (const tc of toolCalls) {
        console.log(await executeTool(tc.toolName, tc.input));
    }
}

await runAgent('What is the current time right now ?');
await Laminar.flush(); 