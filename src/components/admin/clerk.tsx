import { ClerkProvider } from "@clerk/nextjs";

// Clerk styled to match the SOMMA palette. Only admin and sign-in routes load it.
export function AdminClerk({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      appearance={{
        variables: {
          colorPrimary: "#d42b2f",
          colorPrimaryForeground: "#fff6e6",
          colorBackground: "#1d2416",
          colorForeground: "#f3f0d2",
          colorMutedForeground: "#b3b495",
          colorInput: "#131810",
          colorInputForeground: "#f3f0d2",
          colorNeutral: "#f3f0d2",
          borderRadius: "0.7rem",
        },
      }}
    >
      {children}
    </ClerkProvider>
  );
}
