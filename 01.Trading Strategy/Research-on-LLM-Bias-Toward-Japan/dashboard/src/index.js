// Serves /lab/LLMJapan and /api/llmjapan/* without replacing the rest of vibequant.cc.
import { onRequest } from "./gate.js";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/lab/LLMJapan") {
      return Response.redirect(new URL("/lab/LLMJapan/", url), 302);
    }
    if (url.pathname === "/api/llmjapan" || url.pathname.startsWith("/api/llmjapan/")) {
      return onRequest({ request, env });
    }
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("method not allowed", { status: 405 });
    }
    let rest = url.pathname.replace(/^\/lab\/LLMJapan/, "");
    if (rest === "" || rest === "/") rest = "/index.html";
    if (!rest.startsWith("/") || rest.includes("..")) {
      return new Response("bad path", { status: 400 });
    }
    const assetUrl = new URL(request.url);
    assetUrl.pathname = rest;
    return env.ASSETS.fetch(new Request(assetUrl, request));
  },
};
