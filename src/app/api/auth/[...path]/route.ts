import { getAuth } from "@/lib/server/auth";

type RouteHandler = (request: Request, context: { params: Promise<{ path: string[] }> }) => Promise<Response> | Response;

function forward(method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"): RouteHandler {
  return (request, context) => {
    const handler = getAuth().handler() as unknown as Record<string, RouteHandler>;
    return handler[method](request, context);
  };
}

// Every Managed Better Auth request goes through this proxy.
export const GET = forward("GET");
export const POST = forward("POST");
export const PUT = forward("PUT");
export const PATCH = forward("PATCH");
export const DELETE = forward("DELETE");
