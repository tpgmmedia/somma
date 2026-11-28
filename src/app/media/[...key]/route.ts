import { getObject, storageEnabled } from "@/lib/storage";

// Serves uploaded images (event flyers) from Neon storage. Keys are random and
// never reused, so responses can be cached for a year.
export async function GET(_req: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const { key } = await params;
  const path = key.join("/");
  if (!storageEnabled() || !/^[a-z0-9/_.-]+$/i.test(path) || path.includes("..")) {
    return new Response("Not found", { status: 404 });
  }
  const res = await getObject(path);
  if (!res.ok || !res.body) return new Response("Not found", { status: 404 });
  return new Response(res.body, {
    headers: {
      "Content-Type": res.headers.get("content-type") ?? "application/octet-stream",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
