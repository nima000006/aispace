import NextAuth, { type DefaultSession } from "next-auth";
import { PrismaAdapter } from "@auth/prisma-adapter";
import GitHub from "next-auth/providers/github";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { configuredOAuthProviders } from "@/lib/auth-availability";
import { parsedCredentials } from "@/lib/email-auth";

declare module "next-auth" {
  interface Session {
    user: { id: string } & DefaultSession["user"];
  }
}

const oauth = configuredOAuthProviders();

export const { handlers, signIn, signOut, auth } = NextAuth({
  adapter: PrismaAdapter(prisma),
  // JWT strategy required when using CredentialsProvider with an adapter
  session: { strategy: "jwt" },
  providers: [
    ...(oauth.github ? [GitHub({ allowDangerousEmailAccountLinking: true })] : []),
    ...(oauth.google ? [Google({ allowDangerousEmailAccountLinking: true })] : []),
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const input = parsedCredentials.safeParse(credentials);
        if (!input.success) return null;
        const { email, password } = input.data;

        // Existing accounts may predate email normalization. Prefer the exact address.
        const user = await prisma.user.findUnique({ where: { email } })
          ?? (email === email.toLowerCase() ? null : await prisma.user.findUnique({ where: { email: email.toLowerCase() } }));
        if (!user?.password) return null; // OAuth-only account

        const valid = await bcrypt.compare(password, user.password);
        if (!valid) return null;

        return { id: user.id, name: user.name, email: user.email, image: user.image };
      },
    }),
  ],
  pages: {
    signIn: "/en/auth/sign-in",
    error: "/en/auth/sign-in",
  },
  callbacks: {
    session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      if (token.picture) session.user.image = token.picture as string;
      if (token.name) session.user.name = token.name;
      return session;
    },
    jwt({ token, user }) {
      if (user) {
        token.sub = user.id;
        token.name = user.name;
        token.picture = user.image;
      }
      return token;
    },
  },
  trustHost: true,
});
