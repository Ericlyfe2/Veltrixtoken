import { auth } from "@/lib/server/auth";

// Every Managed Better Auth request goes through this proxy.
export const { GET, POST, PUT, PATCH, DELETE } = auth.handler();
