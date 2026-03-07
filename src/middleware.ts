import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
    // `withAuth` augments your `Request` with the user's token.
    function middleware(req) {
        const { token } = req.nextauth;
        const path = req.nextUrl.pathname;

        // Redirect to login if not authenticated and accessing protected routes
        if (!token) {
            if (path.startsWith("/admin") || path.startsWith("/ops") || path.startsWith("/profile")) {
                return NextResponse.redirect(new URL("/login", req.url));
            }
            return;
        }

        // Role-based authorization
        if (path.startsWith("/admin") && token.role !== "ADMIN") {
            // Special exception: Allow OPS to access print pages for orders
            const isOrderPrintPage = path.match(/^\/admin\/orders\/\d+\/print$/);
            if (isOrderPrintPage && token.role === "OPS") {
                // Allow access
            } else {
                return NextResponse.redirect(new URL("/login?error=AccessDenied", req.url));
            }
        }

        if (path.startsWith("/ops") && !["ADMIN", "OPS", "DRIVER"].includes(token.role as string)) {
            // Ops dashboard requires ADMIN, OPS, or DRIVER role
            return NextResponse.redirect(new URL("/login?error=AccessDenied", req.url));
        }
    },
    {
        callbacks: {
            // Return true to allow the middleware function above to run
            // If false, it redirects to login automatically
            authorized: ({ token }) => !!token,
        },
        // We handle the redirect logic purely in the middleware function for finer control
        // If authorized returns false it will redirect here:
        pages: {
            signIn: "/login",
        },
    }
);

// Matcher protects specific routes from being accessed without auth
export const config = {
    matcher: [
        "/admin/:path*",
        "/ops/:path*",
        "/profile/:path*",
        "/orders/:path*",
        "/checkout/:path*"
    ],
};
