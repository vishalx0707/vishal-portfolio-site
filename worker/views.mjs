const visitIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const totalQuery = "SELECT total FROM view_total WHERE id = 1";

function json(data, status = 200, headers = {}) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== "/api/views") return json({ error: "Not found" }, 404);

    try {
      if (request.method === "GET") {
        const count = await env.VIEWS.prepare(totalQuery).first();
        return json(count);
      }
      if (request.method !== "POST") {
        return json({ error: "Method not allowed" }, 405, { Allow: "GET, POST" });
      }
      if (!env.SITE_ORIGIN || request.headers.get("Origin") !== env.SITE_ORIGIN) {
        return json({ error: "Invalid origin" }, 403);
      }
      const visitId = request.headers.get("X-Portfolio-View") || "";
      if (!visitIdPattern.test(visitId)) return json({ error: "Invalid visit" }, 400);

      const [, count] = await env.VIEWS.batch([
        env.VIEWS.prepare("INSERT OR IGNORE INTO view_events (id) VALUES (?)").bind(visitId),
        env.VIEWS.prepare(totalQuery),
      ]);
      return json(count.results[0]);
    } catch {
      console.error(JSON.stringify({ event: "view_counter_unavailable", method: request.method }));
      return json({ error: "View counter unavailable" }, 503);
    }
  },
};
