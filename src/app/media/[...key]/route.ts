import { getObject, storageEnabled } from "@/lib/storage";

// Serves event flyers from Neon storage. Only keys the uploader creates are
// allowed, the type comes from the extension (not from storage), and the
// response can never run as a page.
const KEY = /^events\/[a-z0-9-]{1,100}\/[a-z0-9-]{1,80}\.(jpg|png|webp)$/;
const TYPES = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" } as const;

export async function GET(_req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const { key } = await params;
  const path = key.join("/");
  const m = KEY.exec(path);
  if (!storageEnabled() || !m) return new Response("Not found", { status: 404 });
  const res = await getObject(path);
  if (!res.ok || !res.body) return new Response("Not found", { status: 404 });
  return new Response(res.body, {
    headers: {
      "Content-Type": TYPES[m[1] as keyof typeof TYPES],
      "Cache-Control": "public, max-age=31536000, immutable",
      "Content-Disposition": "inline",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
