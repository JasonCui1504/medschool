import { iconImage } from "@/lib/icon-image";

// PNG icons for the home-screen app: /icons/192.png, /icons/512.png, /icons/maskable-512.png.
export async function GET(_req: Request, ctx: { params: Promise<{ name: string }> }) {
  const { name } = await ctx.params;
  const m = /^(maskable-)?(192|512)\.png$/.exec(name);
  if (!m) return new Response("Not found", { status: 404 });
  return iconImage(Number(m[2]), !!m[1]);
}
