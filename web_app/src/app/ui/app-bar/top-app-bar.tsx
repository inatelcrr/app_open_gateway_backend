"use client";

import AppBarUnauthenticatedWrapper from "@/app/ui/app-bar/app-bar-unauthenticated-wrapper";
import AppBarWrapper from "@/app/ui/app-bar/app-bar-wrapper";
import { useUserContext } from "@/services/authenticator/user-provider";

export default function TopAppBar() {
    const userContext = useUserContext()
    return (
        <>
            {(userContext && userContext.authUserInfo) ? <AppBarWrapper userContext={userContext} /> : <AppBarUnauthenticatedWrapper />}
        </>
    )
}