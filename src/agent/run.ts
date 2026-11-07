import "dotenv/config";
import { generateText, type ModelMessage } from "ai";
import { openai } from "@ai-sdk/openai";
import { Laminar, getTracer } from "@lmnr-ai/lmnr";
import { SYSTEM_PROMPT  } from "./system/prompt";
import type { AgentCallbacks } from "../types";
import { tools } from "./tools/index";
import { executeTool } from "./executeTools";

const MODEL_NAME = 'gpt-5-mini';

Laminar.initialize();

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
    
    console.log(text, toolCalls);

    for (const tc of toolCalls) {
        console.log(await executeTool(tc.toolName, tc.input));
    }
}


await runAgent('What is the current time right now ? ');
await Laminar.flush();