import { auth } from "@/lib/server/neon-auth";

export default auth.middleware({
  loginUrl: "/",
});

export const config = {
  matcher: ["/dashboard/:path*"],
};
