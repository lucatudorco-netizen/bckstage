"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { AuthForm } from "@/components/onboarding/AuthForm";

function LogIn() {
  const params = useSearchParams();
  return <AuthForm mode="login" invite={params.get("invite")} next={params.get("next")} />;
}

export default function LogInPage() {
  return (
    <Suspense>
      <LogIn />
    </Suspense>
  );
}
