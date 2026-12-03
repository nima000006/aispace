import { AuthPage } from "@/features/auth/auth-page";

import { configuredOAuthProviders } from "@/lib/auth-availability";

export default function SignUp() {
  return <AuthPage mode="sign-up" oauth={configuredOAuthProviders()} />;
}
