import "dotenv/config";
import { streamText, type ModelMessage } from "ai";
import { openai } from "@ai-sdk/openai";
import { Laminar, getTracer } from "@lmnr-ai/lmnr";
import { SYSTEM_PROMPT  } from "./system/prompt.ts";
import type { AgentCallbacks, ToolCallInfo } from "../types.ts";
import { tools } from "./tools/index.ts";
import { executeTool } from "./executeTools.ts";
import { filterCompatibleMessages } from "./system/filterMessages.ts";
const MODEL_NAME = 'gpt-5-mini';

Laminar.initialize({
    projectApiKey: process.env.LMNR_PROJECT_API_KEY
});

export const runAgent = async (
    userMessage: string,
    conversationHistory: ModelMessage[],
    callbacks: AgentCallbacks
): Promise<ModelMessage[]> => {
    const workingHistory = filterCompatibleMessages(conversationHistory);

    const messages: ModelMessage[] = [
        {
            role: 'system',
            content: SYSTEM_PROMPT
        },
        ...workingHistory,
        {
            role: 'user',
            content: userMessage
        }
    ];

    let fullResponse = "";

    while (true) {
        const result = streamText({
            model: openai(MODEL_NAME),
            messages,
            tools,
            providerOptions: { openai: { store: false } },
            experimental_telemetry: {
                isEnabled: true,
                tracer: getTracer(),
            },
         });

        const toolCalls: ToolCallInfo[] = [];
        let currentText = "";
        let streamError: Error | null = null;

        try {
            for await (const chunk of result.fullStream) {
                if (chunk.type === 'text-delta') { // new token came in
                    currentText += chunk.text;
                    callbacks.onToken(chunk.text);
                }

                if (chunk.type === 'tool-call') {
                    const input = 'input' in chunk ? chunk.input : {};
                    
                    toolCalls.push({ 
                        toolCallId: chunk.toolCallId,
                        toolName: chunk.toolName,
                        args: input as any
                    });

                    callbacks.onToolCallStart(chunk.toolName, input);
                }
            }
        } catch (err) {
            streamError = err as Error;
            
            if (!currentText && !streamError.message.includes('No output generated')) {
                throw streamError;
            }
        }

        fullResponse += currentText;

        if (streamError && !currentText) {
            fullResponse = 'Sorry about that.';
            callbacks.onToken(fullResponse);
            break;
        }

        const finishReason = await result.finishReason;

        if (finishReason !== 'tool-calls' || toolCalls.length === 0) {
            const responseMessages = await result.response;
            messages.push(...responseMessages.messages);
            break;
        }

        const responseMessages = await result.response;
        messages.push(...responseMessages.messages);
    }

    callbacks.onComplete(fullResponse);

    return messages;
}


// await runAgent('What is the current time right now ?');
// await Laminar.flush(); 

// export const runAgent = async (
//     userMessage: string,
//     conversationHistory: ModelMessage[],
//     callbacks: AgentCallbacks
// ): Promise<void> => {
//     const { text, toolCalls } = await generateText({
//         model: openai(MODEL_NAME),
//         prompt: userMessage,
//         system: SYSTEM_PROMPT,
//         tools,
//         experimental_telemetry: {
//             isEnabled: true,
//             tracer: getTracer(),
//         },
//     });
    
//     // console.log(toolCalls);

//     for (const tc of toolCalls) {
//         console.log(await executeTool(tc.toolName, tc.input));
//     }
// }
