import { getStore } from "@netlify/blobs";

// 2026-12-02: the export now needs a password, because the old saves contain participants' names.
// Set it once in Netlify (Site configuration → Environment variables, or `netlify env:set EXPORT_KEY <password>`),
// then download with  https://<site>/api/export-data?key=<password>
export default async (req) => {
  const secret = process.env.EXPORT_KEY;
  const given = new URL(req.url).searchParams.get("key") || req.headers.get("x-export-key");
  if (!secret || given !== secret) return new Response("Forbidden", { status: 403 });

  try {
    const store = getStore("experiment-data");
    const { blobs } = await store.list();

    let allData = [];
    for (const blob of blobs) {
      const data = await store.get(blob.key, { type: "json" });
      allData.push({ filename: blob.key, data });
    }

    return new Response(JSON.stringify(allData, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": "attachment; filename=ALL_EXPERIMENT_DATA.json",
        "Cache-Control": "no-store"
      }
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
};

export const config = {
  path: "/api/export-data"
};
