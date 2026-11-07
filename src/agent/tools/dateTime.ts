import { tool } from 'ai';
import { z } from 'zod';

export const dateTime = tool({
    description: "Returns the current time and date. Use this this tool before any time realted task",
    inputSchema: z.object({}),
    execute: async () => {
        return new Date().toISOString();
    }
});