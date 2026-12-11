import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_public/blog/$slug")({
  beforeLoad: ({ params }) => {
    throw redirect({ to: "/ghiduri/$slug", params: { slug: params.slug }, statusCode: 301 });
  },
});
