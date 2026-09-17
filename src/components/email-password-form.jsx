"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GoogleGlyph } from "@/components/google-glyph";
import { useAuth } from "@/components/auth-provider";
import { getAuthErrorKey } from "@/lib/auth-errors";
import { Loader2 } from "lucide-react";

function ErrorBanner({ message }) {
  return (
    <div className="rounded-2xl bg-red-600/15 px-3 py-2.5 text-1xs text-red-600 dark:text-red-200">
      {message}
    </div>
  );
}

function InfoBanner({ message }) {
  return (
    <div className="rounded-2xl bg-blue-600/10 px-3 py-2.5 text-1xs text-blue-700 dark:text-blue-200">
      {message}
    </div>
  );
}

export function EmailPasswordForm() {
  const t = useTranslations("signin");
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    loading,
    supabaseConfigured,
    signInWithGoogle,
    updatePassword,
    recoveryActive,
  } = useAuth();

  const isRecovery = searchParams?.get("recovery") === "1";
  const rawRedirect = searchParams?.get("redirect") || "/";
  const redirectTarget = rawRedirect.startsWith("/") ? rawRedirect : "/";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState(null);
  const [info, setInfo] = useState(null);
  const [resetDone, setResetDone] = useState(false);

  const run = async (fn) => {
    setError(null);
    setInfo(null);
    setProcessing(true);
    try {
      await fn();
    } catch (err) {
      console.error("Auth action failed", err);
      setError(t(getAuthErrorKey(err) ?? "generic"));
    } finally {
      setProcessing(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setInfo(null);
    setProcessing(true);
    try {
      const returnPath = `/account?redirect=${encodeURIComponent(redirectTarget)}`;
      await signInWithGoogle(returnPath);
    } catch (err) {
      console.error("Failed to start Google sign-in", err);
      setError(supabaseConfigured ? t("errSignIn") : t("errProvider"));
    } finally {
      setProcessing(false);
    }
  };

  const handleResetSubmit = async (event) => {
    event.preventDefault();

    if (password.length < 6) {
      setError(t("passwordTooShort"));
      return;
    }

    if (password !== confirmPassword) {
      setError(t("passwordsDontMatch"));
      return;
    }

    await run(async () => {
      await updatePassword(password);
      setResetDone(true);
      setInfo(t("passwordUpdated"));
    });
  };

  if (isRecovery) {
    if (loading) {
      return (
        <div className="flex items-center justify-center py-4">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      );
    }

    if (!recoveryActive) {
      return (
        <div className="space-y-3">
          <ErrorBanner message={t("linkExpired")} />
          <Button
            type="button"
            variant="outline"
            className="w-full justify-center gap-2 rounded-full text-xs font-semibold h-11 border-border text-foreground hover:bg-muted/50"
            onClick={handleGoogle}
            disabled={processing || !supabaseConfigured}
          >
            <GoogleGlyph />
            {t("signInWithGoogle")}
          </Button>
        </div>
      );
    }

    if (resetDone) {
      return (
        <div className="space-y-3">
          <InfoBanner message={info} />
          <Button
            type="button"
            className="w-full rounded-full bg-foreground text-xs font-semibold text-background hover:bg-foreground/95 h-11"
            onClick={() => router.replace(redirectTarget)}
          >
            {t("continue")}
          </Button>
        </div>
      );
    }

    return (
      <form onSubmit={handleResetSubmit} className="space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor="new-password">{t("newPassword")}</Label>
          <Input
            id="new-password"
            type="password"
            value={password}
            onChange={(e) => { setPassword(e.target.value); setError(null); }}
            required
            minLength={6}
            autoComplete="new-password"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="confirm-password">{t("confirmPassword")}</Label>
          <Input
            id="confirm-password"
            type="password"
            value={confirmPassword}
            onChange={(e) => { setConfirmPassword(e.target.value); setError(null); }}
            required
            minLength={6}
            autoComplete="new-password"
          />
        </div>
        {error ? <ErrorBanner message={error} /> : null}
        <Button
          type="submit"
          className="w-full rounded-full bg-foreground text-xs font-semibold text-background hover:bg-foreground/95 h-11"
          disabled={processing || !supabaseConfigured}
        >
          {processing ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            t("updatePassword")
          )}
        </Button>
      </form>
    );
  }

  return (
    <div className="space-y-3">
      {error ? <ErrorBanner message={error} /> : null}
      <Button
        type="button"
        onClick={handleGoogle}
        disabled={processing || !supabaseConfigured}
        className="w-full justify-center gap-3 rounded-full bg-foreground text-xs font-semibold text-background hover:bg-foreground/95 h-11"
      >
        <GoogleGlyph />
        {t("signInWithGoogle")}
      </Button>
      <InfoBanner message={t("emailMaintenance")} />
    </div>
  );
}