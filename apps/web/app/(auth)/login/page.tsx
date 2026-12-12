"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { AuthForm } from "@/components/onboarding/AuthForm";

function LogIn() {
  return <AuthForm mode="login" invite={useSearchParams().get("invite")} />;
}

/** `/login`: back to Today (or onboarding, or the label roster). */
export default function LogInPage() {
  return (
    <Suspense>
      <LogIn />
    </Suspense>
  );
}
