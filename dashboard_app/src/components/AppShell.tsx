"use client";

import { useState, type ReactNode } from "react";
import NextLink from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AppBar, Box, Button, Toolbar, Typography } from "@mui/material";
import { signOutAction } from "@/services/auth-actions";

interface AppShellProps {
  // Display label read from the httpOnly cookie on the server; never a token.
  email?: string;
  children: ReactNode;
}

// Header with sign-out for the authenticated area. The sign-in page is rendered bare.
export function AppShell({ email, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  if (pathname === "/signin") {
    return <>{children}</>;
  }

  async function handleSignOut(): Promise<void> {
    setSigningOut(true);
    try {
      // R12: GlobalSignOut on the server revokes the refresh token, then the cookies are cleared.
      await signOutAction();
    } finally {
      router.replace("/signin");
      router.refresh();
    }
  }

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "background.default" }}>
      <AppBar position="static">
        <Toolbar>
          {/* Title doubles as the way back to the campaigns list. */}
          <Typography
            variant="h6"
            component={NextLink}
            href="/"
            sx={{ flexGrow: 1, color: "inherit", textDecoration: "none", "&:hover": { textDecoration: "underline" } }}
          >
            Dashboard de Marketing
          </Typography>
          {email && (
            <Typography variant="body2" sx={{ mr: 2 }}>
              {email}
            </Typography>
          )}
          <Button color="inherit" onClick={handleSignOut} disabled={signingOut}>
            Sair
          </Button>
        </Toolbar>
      </AppBar>
      <Box component="main" sx={{ p: 3 }}>
        {children}
      </Box>
    </Box>
  );
}
