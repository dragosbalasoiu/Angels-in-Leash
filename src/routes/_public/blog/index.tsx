import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_public/blog/")({
  beforeLoad: () => {
    throw redirect({ to: "/ghiduri", statusCode: 301 });
  },
});
