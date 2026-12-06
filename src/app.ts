import { randomUUID } from "node:crypto";
import cors from "@fastify/cors";
import Fastify, { type FastifyServerOptions } from "fastify";
import { evaluate } from "./checks/evaluate.js";
import type { Config } from "./config.js";
import type { CheckRequest, CheckResult } from "./types.js";

const checkRequestSchema = {
  type: "object",
  required: ["contract", "method", "args"],
  additionalProperties: false,
  properties: {
    // Soroban contract strkey: "C" followed by 55 base32 characters.
    contract: { type: "string", pattern: "^C[A-Z2-7]{55}$" },
    // Soroban function names are symbols of up to 32 characters.
    method: { type: "string", pattern: "^[A-Za-z0-9_]{1,32}$" },
    args: {
      type: "object",
      maxProperties: 32,
      additionalProperties: { type: "string", maxLength: 1024 },
    },
  },
} as const;

export async function buildApp(config: Config, options: FastifyServerOptions = {}) {
  const app = Fastify(options);

  await app.register(cors, { origin: config.corsOrigin });

  app.get("/health", async () => ({ status: "ok", network: config.network }));

  app.post<{ Body: CheckRequest; Reply: CheckResult }>(
    "/checks",
    { schema: { body: checkRequestSchema } },
    async (request) => {
      const action = request.body;
      return {
        checkId: randomUUID(),
        checkedAt: new Date().toISOString(),
        network: config.network,
        decodedAction: action,
        ...evaluate(action, config),
      };
    },
  );

  return app;
}
