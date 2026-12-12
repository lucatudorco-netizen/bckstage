"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { AuthForm } from "@/components/onboarding/AuthForm";

function SignUp() {
  return <AuthForm mode="signup" invite={useSearchParams().get("invite")} />;
}

/** `/signup`: new artist account, then onboarding. */
export default function SignUpPage() {
  return (
    <Suspense>
      <SignUp />
    </Suspense>
  );
}
