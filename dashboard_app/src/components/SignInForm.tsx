"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Alert, Box, Button, Card, CardContent, Stack, TextField, Typography } from "@mui/material";
import {
  completeNewPasswordAction,
  confirmMfaAction,
  signInAction,
} from "@/services/auth-actions";
import type { SignInStep } from "@/types/actions";

type Step = "credentials" | "newPassword" | "mfa";

// Admin-created users only (there is no sign-up). Steps: password -> (first access: new
// password) -> SMS code. All calls are server actions; the Cognito session and the resulting
// tokens stay on the server (httpOnly cookies) and are never exposed to this component.
export function SignInForm() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("credentials");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [code, setCode] = useState("");
  const [destination, setDestination] = useState<string | undefined>(undefined);
  // Attributes Cognito requires with the new password at first access (usually empty).
  const [requiredAttributes, setRequiredAttributes] = useState<string[]>([]);
  const [phoneNumber, setPhoneNumber] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function restart(): void {
    setStep("credentials");
    setPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setCode("");
    setDestination(undefined);
    setRequiredAttributes([]);
    setPhoneNumber("");
  }

  function applyResult(result: SignInStep): void {
    switch (result.status) {
      case "AUTHENTICATED":
        router.replace("/");
        router.refresh();
        return;
      case "NEW_PASSWORD_REQUIRED":
        setError(null);
        setPassword("");
        setRequiredAttributes(result.requiredAttributes);
        setStep("newPassword");
        return;
      case "SMS_MFA":
        setError(null);
        setPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setDestination(result.destination);
        setStep("mfa");
        return;
      case "ERROR":
        setError(result.message);
        if (result.restart) {
          restart();
        }
        return;
    }
  }

  async function run(action: () => Promise<SignInStep>): Promise<void> {
    setSubmitting(true);
    setError(null);
    try {
      applyResult(await action());
    } catch {
      setError("Falha de comunicação com o servidor. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (step === "credentials") {
      void run(() => signInAction({ email, password }));
    } else if (step === "newPassword") {
      if (newPassword !== confirmPassword) {
        setError("As senhas não conferem.");
        return;
      }
      const attributes: Record<string, string> = {};
      if (requiredAttributes.includes("phone_number")) {
        attributes.phone_number = phoneNumber.trim();
      }
      void run(() => completeNewPasswordAction({ newPassword, attributes }));
    } else {
      void run(() => confirmMfaAction({ code }));
    }
  }

  return (
    <Box sx={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", p: 2 }}>
      <Card sx={{ width: "100%", maxWidth: 420 }}>
        <CardContent>
          <Box component="form" onSubmit={handleSubmit} noValidate>
            <Stack spacing={2}>
              <Typography variant="h5" component="h1">
                Dashboard de Marketing
              </Typography>

              {error && (
                <Alert severity="error" role="alert">
                  {error}
                </Alert>
              )}

              {step === "credentials" && (
                <>
                  <TextField
                    label="E-mail"
                    type="email"
                    autoComplete="username"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    disabled={submitting}
                    required
                    autoFocus
                    fullWidth
                  />
                  <TextField
                    label="Senha"
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    disabled={submitting}
                    required
                    fullWidth
                  />
                </>
              )}

              {step === "newPassword" && (
                <>
                  <Typography variant="body2" color="text.secondary">
                    Primeiro acesso: defina uma nova senha para continuar.
                  </Typography>
                  <TextField
                    label="Nova senha"
                    type="password"
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                    disabled={submitting}
                    required
                    autoFocus
                    fullWidth
                    helperText="Mínimo de 8 caracteres, com maiúscula, minúscula, número e símbolo."
                  />
                  <TextField
                    label="Confirmar nova senha"
                    type="password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    disabled={submitting}
                    required
                    fullWidth
                  />
                  {requiredAttributes.includes("phone_number") && (
                    <TextField
                      label="Telefone (formato internacional)"
                      type="tel"
                      autoComplete="tel"
                      value={phoneNumber}
                      onChange={(event) => setPhoneNumber(event.target.value)}
                      disabled={submitting}
                      required
                      fullWidth
                      placeholder="+5535999999999"
                      helperText="Necessário para o segundo fator por SMS."
                    />
                  )}
                </>
              )}

              {step === "mfa" && (
                <>
                  <Typography variant="body2" color="text.secondary">
                    {destination
                      ? `Enviamos um código por SMS para ${destination}.`
                      : "Enviamos um código por SMS para o seu telefone."}
                  </Typography>
                  <TextField
                    label="Código de verificação"
                    autoComplete="one-time-code"
                    value={code}
                    onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                    disabled={submitting}
                    required
                    autoFocus
                    fullWidth
                    slotProps={{ htmlInput: { inputMode: "numeric", pattern: "[0-9]*", maxLength: 6 } }}
                  />
                </>
              )}

              <Button type="submit" variant="contained" size="large" disabled={submitting}>
                {submitting ? "Aguarde..." : step === "mfa" ? "Verificar" : step === "newPassword" ? "Definir senha" : "Entrar"}
              </Button>

              {step !== "credentials" && (
                <Button type="button" onClick={restart} disabled={submitting}>
                  Voltar
                </Button>
              )}
            </Stack>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
}
