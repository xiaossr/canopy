export const API_PATHS = {
    status: "/api/room/status",
    attempt: "/api/room/attempt",
} as const;

export const MAX_INSTRUCTION_CHARACTERS = 800;
export const MAX_ACTIONS = 24;

export const MODEL_TIMEOUT_MS = 15_000;
export const REQUEST_TIMEOUT_MS = 18_000;
