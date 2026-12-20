// Select only a pooled sibling of the same Neon endpoint, never a different DB.
function route(env) {
  const url = new URL(env.DATABASE_URL || env.POSTGRES_URL);
  const neon = /^([a-z0-9-]+)\.([a-z0-9.-]+)\.neon\.tech$/.exec(url.hostname);
  if (!neon) return {url, region:"unknown", pooled:false};
  const [, endpoint, suffix] = neon;
  if (!endpoint.endsWith("-pooler")) {
    const sibling = endpoint + "-pooler." + suffix + ".neon.tech";
    if (env.PGHOST === sibling) url.hostname = sibling;
  }
  const region = suffix.split(".").find(part => /^[a-z]{2}-[a-z]+-\d$/.test(part)) || "unknown";
  return {url, region, pooled:url.hostname.includes("-pooler.")};
}
module.exports = {route};
