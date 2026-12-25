import type {
  EvalData,
  SingleTurnResult,
  MultiTurnEvalData,
  MultiTurnResult,
} from "./types.ts";

import { generateText, stepCountIs, tool, type ToolSet } from "ai";
import { openai } from "@ai-sdk/openai";
import { z } from "zod";
import { buildMessages } from "./utils.ts";

const TOOL_DEFINITIONS: Record<string, { description: string, parameters: z.ZodType }> = {
  readFile: {
    description: "Read the content of a file at the specified path",
    parameters: z.object({
      path: z.string().describe("the path to the file that you want to read"),
    })
  },
  writeFile: {
    description: "Write given content to the file at the given path",
    parameters: z.object({
      path: z.string().describe("the path to the file that you want to write to"),
      content: z.string().describe("the content that you want to write to the file")
    })
  },
  listFiles: {
    description: "List all the filese in a directory",
    parameters: z.object({
      path: z.string().describe("the path to the directory in which you want to list the files")
    })
  },
  deleteFile: {
    description: "Deletes a file on a given path and nam",
    parameters: z.object({
      path: z.string().describe("the path to the file you want to delete")
    })
  },
  runCommand: {
    description: 'Execute a shell command and return its output',
    parameters: z.object({
      command: z.string().describe("the shell command to execute")
    })
  }
}

export const singleTurnExecutorWithMocks = async (data: EvalData) => {
  const messages = buildMessages(data);

  const tools: ToolSet = {};
  
  for (const toolName of data.tools) {
    const def = TOOL_DEFINITIONS[toolName];

    if (def) {
      tools[toolName] = tool({
        description: def.description,
        inputSchema: def.parameters
      });
    }
  }

  const { toolCalls } = await generateText({
    model: openai(data.config?.model ?? 'gpt-5-mini'),
    messages, 
    tools,
    stopWhen: stepCountIs(1),
    temperature: data.config?.temperature ?? undefined,
    providerOptions: {
      openai: {
        reasoningEffort: "high"
      }
    }
  });

  const calls = toolCalls.map(tc => ({
    toolName: tc.toolName,
    args: tc.input
  }));

  const toolNames = toolCalls.map((tc => tc.toolName));

  return {
    toolCalls,
    toolNames,
    selectedAny: toolNames.length > 0
  }
}

