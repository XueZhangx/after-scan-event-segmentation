import { getStore } from "@netlify/blobs";

// 2026-12-02: file names (blob keys) may contain only letters, digits, "-" and "_".
// Before, the key was built from whatever the participant typed (their name); a name with "(" ")" was saved but
// could not be read back (NoSuchKey). The page now sends "sub-0XX"; anything else is cleaned here as well.
const safe = (s, fallback) => {
  const t = String(s ?? "").normalize("NFKC").replace(/[^A-Za-z0-9_-]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 40);
  return t || fallback;
};

export default async (req) => {
  if (req.method !== "POST") return new Response("Only POST allowed", { status: 405 });

  try {
    const payload = await req.json();
    const store = getStore("experiment-data");

    const pid = safe(payload.prolific_pid, "sub-unknown");
    const type = safe(payload.upload_type, "data");
    // e.g. sub-023_main_1680000000000.json
    const filename = `${pid}_${type}_${Date.now()}.json`;

    await store.setJSON(filename, payload);

    // read it back once, so a failed save is reported to the page instead of being lost silently
    const check = await store.getMetadata(filename);
    if (!check) return new Response(JSON.stringify({ error: "saved but not readable", key: filename }), { status: 500 });

    return new Response(JSON.stringify({ success: true, key: filename }), { status: 200 });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
};

export const config = { path: "/api/save-data" };
