import { body, route } from "@/lib/route";
import { getSettings, saveSettings } from "@/lib/settings";

export const GET = route(async () => getSettings());

export const PATCH = route(async (request) => {
  const rejected = await saveSettings(await body(request));
  return { ok: true, rejected };
});
