import { AuthPage } from "@/features/auth/auth-page";

import { configuredOAuthProviders } from "@/lib/auth-availability";

export default function SignIn() {
  return <AuthPage mode="sign-in" oauth={configuredOAuthProviders()} />;
}
