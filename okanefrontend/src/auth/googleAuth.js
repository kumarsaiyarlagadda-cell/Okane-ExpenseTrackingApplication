const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

let initialized = false;
let activeCredentialHandler = null;

export function isGoogleConfigured() {
  return Boolean(CLIENT_ID && !CLIENT_ID.includes("your-google-client-id"));
}

export function loadGoogleScript() {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.id) {
      resolve();
      return;
    }

    const existing = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("Failed to load Google Identity Services")));
      return;
    }

    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Google Identity Services"));
    document.head.appendChild(script);
  });
}

export async function initializeGoogleAuth(onCredential) {
  if (!isGoogleConfigured()) {
    console.warn("Google Client ID is not configured in .env (VITE_GOOGLE_CLIENT_ID). Google Sign-In is disabled.");
    return false;
  }

  await loadGoogleScript();

  activeCredentialHandler = onCredential;

  if (!initialized && window.google?.accounts?.id) {
    window.google.accounts.id.initialize({
      client_id: CLIENT_ID,
      callback: (response) => {
        if (activeCredentialHandler && response?.credential) {
          activeCredentialHandler(response.credential);
        }
      },
      auto_select: true,
      cancel_on_tap_outside: true,
      use_fedcm_for_prompt: true,
    });
    initialized = true;
  }
  return true;
}

export function promptOneTap() {
  if (isGoogleConfigured() && window.google?.accounts?.id) {
    window.google.accounts.id.prompt();
  }
}

export function mountGoogleButton(container, width = 320) {
  if (isGoogleConfigured() && window.google?.accounts?.id && container) {
    container.innerHTML = "";
    
    // Create a div for the actual Google button
    const buttonDiv = document.createElement("div");
    buttonDiv.style.width = "100%";
    buttonDiv.style.display = "flex";
    buttonDiv.style.justifyContent = "center";
    buttonDiv.style.alignItems = "center";
    
    container.appendChild(buttonDiv);
    
    window.google.accounts.id.renderButton(buttonDiv, {
      type: "standard",
      theme: "outline",
      size: "large",
      text: "continue_with",
      shape: "pill",
      width: Math.max(240, Math.min(width, 400)),
      logo_alignment: "left",
    });
  }
}
