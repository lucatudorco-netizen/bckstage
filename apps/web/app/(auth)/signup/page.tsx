"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { AuthForm } from "@/components/onboarding/AuthForm";

function SignUp() {
  const params = useSearchParams();
  return <AuthForm mode="signup" invite={params.get("invite")} next={params.get("next")} />;
}

/** `/signup`: new artist account, then onboarding. */
export default function SignUpPage() {
  return (
    <Suspense>
      <SignUp />
    </Suspense>
  );
}
