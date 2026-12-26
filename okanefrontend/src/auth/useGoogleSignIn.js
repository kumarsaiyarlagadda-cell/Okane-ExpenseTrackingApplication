import { useCallback, useEffect, useRef } from "react";
import API from "../api";
import { saveAuthSession } from "./authStorage";
import {
  initializeGoogleAuth,
  isGoogleConfigured,
} from "./googleAuth";

export function useGoogleSignIn({ onError, onSuccess, enableOneTap = false }) {
  const handlerRef = useRef(null);
  const isInitializedRef = useRef(false);

  const handleGoogleCredential = useCallback(async (idToken) => {
    try {
      const response = await API.post("/auth/google", { idToken });
      const { token, user, onboardingCompleted } = response.data;

      saveAuthSession({
        token,
        user,
        provider: user?.provider || "GOOGLE",
      });

      if (onSuccess) {
        onSuccess({ token, user, onboardingCompleted });
      }
    } catch (err) {
      const message =
        err.response?.data?.error ||
        (err.message?.includes("Network Error")
          ? "Network error. Please check your connection and try again."
          : "Google authentication failed. Please try again.");

      if (onError) {
        onError(message);
      }
    }
  }, [onError, onSuccess]);

  handlerRef.current = handleGoogleCredential;

  useEffect(() => {
    let cancelled = false;

    const setup = async () => {
      if (!isGoogleConfigured()) {
        console.warn("Google Client ID not configured. Set VITE_GOOGLE_CLIENT_ID in .env file.");
        return;
      }

      if (isInitializedRef.current) {
        return; // Already initialized
      }

      try {
        const ok = await initializeGoogleAuth((credential) => {
          handlerRef.current?.(credential);
        });

        if (cancelled || !ok) return;

        isInitializedRef.current = true;

        // Prompt One Tap if enabled
        if (enableOneTap && window.google?.accounts?.id) {
          // Delay to ensure page is fully loaded
          setTimeout(() => {
            window.google.accounts.id.prompt();
          }, 500);
        }
      } catch (err) {
        console.warn("Google Sign-In initialization skipped:", err.message);
      }
    };

    setup();

    return () => {
      cancelled = true;
    };
  }, [enableOneTap]);

  const triggerGoogleSignIn = useCallback(() => {
    if (!isGoogleConfigured()) {
      if (onError) {
        onError("Google Sign-In is not configured. Please contact support.");
      }
      return;
    }

    if (window.google?.accounts?.id) {
      // Trigger the Google One Tap prompt
      window.google.accounts.id.prompt();
    } else {
      if (onError) {
        onError("Google Sign-In is still loading. Please try again.");
      }
    }
  }, [onError]);

  return { triggerGoogleSignIn };
}

