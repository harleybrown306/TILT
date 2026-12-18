import { Suspense } from "react";
import LoginForm from "./login-form";
import { limitedBetaEnabled } from "@/lib/limited-beta";

export default function LoginPage() {
  return <Suspense fallback={<main className="min-h-screen bg-[var(--tilt-paper)]" />}><LoginForm limitedBeta={limitedBetaEnabled()} /></Suspense>;
}
