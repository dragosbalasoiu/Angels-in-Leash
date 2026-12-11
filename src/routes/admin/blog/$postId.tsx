import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/admin/blog/$postId")({
  beforeLoad: ({ params }) => {
    throw redirect({ to: "/admin/ghiduri/$postId", params: { postId: params.postId } });
  },
});
