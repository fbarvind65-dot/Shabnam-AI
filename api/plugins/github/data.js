const { verifyOwnerRequest, getAdminServices } = require("../../../lib/firebase-admin");
const { appConfig, installationToken } = require("../../../lib/github-app");

function safeRepo(value) {
  return typeof value === "string" && /^[A-Za-z0-9_.-]{1,100}\\/[A-Za-z0-9_.-]{1,100}$/.test(value);
}
async function github(path, token) {
  const response = await fetch("https://api.github.com" + path, {
    headers: { Accept: "application/vnd.github+json", Authorization: "Bearer " + token, "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "Shabnam-AI" }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(response.status === 404 ? "Repository not found or this GitHub App is not installed on it." : response.status === 403 ? "GitHub App permission or API rate limit restriction." : "GitHub API request failed.");
    error.status = response.status;
    throw error;
  }
  return data;
}
module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed." });
  try {
    const owner = await verifyOwnerRequest(req);
    const setup = appConfig();
    if (!setup.ok) return res.status(503).json({ error: "GitHub App setup required.", missing: setup.missing });
    const snapshot = await getAdminServices().db.doc("users/" + owner.uid + "/integrations/github-app").get();
    if (!snapshot.exists || snapshot.data().status !== "connected" || !snapshot.data().installationId) return res.status(409).json({ error: "GitHub App is not installed for this owner." });
    const token = await installationToken(snapshot.data().installationId);
    const view = String(req.query.view || "repositories");
    let data;
    if (view === "repositories") {
      const rows = await github("/installation/repositories?per_page=100", token);
      data = (rows.repositories || []).map((repo) => ({ full_name: repo.full_name, name: repo.name, private: !!repo.private, description: repo.description || "", html_url: repo.html_url, default_branch: repo.default_branch, updated_at: repo.updated_at }));
    } else if ((view === "issues" || view === "pulls") && safeRepo(req.query.repo)) {
      const endpoint = view === "issues" ? "issues" : "pulls";
      const rows = await github("/repos/" + req.query.repo + "/" + endpoint + "?state=open&per_page=30&sort=updated&direction=desc", token);
      data = rows.filter((item) => view !== "issues" || !item.pull_request).map((item) => ({ number: item.number, title: item.title, state: item.state, html_url: item.html_url, user: item.user?.login || "", updated_at: item.updated_at, body: String(item.body || "").slice(0, 1500) }));
    } else return res.status(400).json({ error: "Use view=repositories, or view=issues/pulls with a valid repo=owner/name." });
    return res.status(200).json({ ok: true, view, data, access: "github-app-read-only" });
  } catch (error) {
    return res.status(error.status || (error.message === "GitHub App is not installed for this owner." ? 409 : 403)).json({ error: error.message || "GitHub integration unavailable." });
  }
};
