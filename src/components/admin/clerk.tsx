import { ClerkProvider } from "@clerk/nextjs";

// Clerk styled to match the SOMMA palette. Only admin and sign-in routes load it.
export function AdminClerk({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      appearance={{
        variables: {
          colorPrimary: "#e8a63a",
          colorPrimaryForeground: "#140e03",
          colorBackground: "#141b16",
          colorForeground: "#e8ebe2",
          colorMutedForeground: "#9ba59c",
          colorInput: "#0b0f0d",
          colorInputForeground: "#e8ebe2",
          colorNeutral: "#e8ebe2",
          borderRadius: "0.7rem",
        },
      }}
    >
      {children}
    </ClerkProvider>
  );
}
