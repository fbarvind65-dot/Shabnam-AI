const { verifyOwnerRequest, getAdminServices } = require("../../../lib/firebase-admin");
const { decryptToken } = require("../../../lib/github-oauth");

function safeRepo(value) {
  return typeof value === "string" && /^[A-Za-z0-9_.-]{1,100}\/[A-Za-z0-9_.-]{1,100}$/.test(value);
}
async function github(path, token) {
  const headers = {
    "Accept": "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "Shabnam-AI"
  };
  if (token) headers.Authorization = "Bearer " + token;
  const response = await fetch("https://api.github.com" + path, { headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(
      response.status === 404 ? "Repository not found or private repository access is not granted." :
      response.status === 401 ? "GitHub authorization expired. Reconnect the account." :
      response.status === 403 ? "GitHub API rate limit or permission restriction. Try again later." :
      "GitHub API request failed."
    );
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
    const snapshot = await getAdminServices().db.doc("users/" + owner.uid + "/integrations/github").get();
    if (!snapshot.exists || snapshot.data().status !== "connected" || !snapshot.data().token) {
      return res.status(409).json({ error: "GitHub account is not connected." });
    }
    const saved = snapshot.data();
    const token = decryptToken(saved.token);
    const scopes = Array.isArray(saved.scopes) ? saved.scopes : [];
    const view = String(req.query.view || "repositories");
    let data;
    if (view === "repositories") {
      const rows = await github("/user/repos?per_page=50&sort=updated&affiliation=owner,collaborator,organization_member", token);
      data = rows.map((repo) => ({
        full_name: repo.full_name, name: repo.name, private: !!repo.private,
        description: repo.description || "", html_url: repo.html_url,
        default_branch: repo.default_branch, updated_at: repo.updated_at
      }));
    } else if ((view === "issues" || view === "pulls") && safeRepo(req.query.repo)) {
      const endpoint = view === "issues" ? "issues" : "pulls";
      // Without the broad classic OAuth "repo" scope, public GitHub endpoints
      // still work. Do not request unnecessary write-capable permissions.
      const repoToken = scopes.includes("repo") ? token : null;
      const rows = await github("/repos/" + req.query.repo + "/" + endpoint + "?state=open&per_page=30&sort=updated&direction=desc", repoToken);
      data = rows.filter((item) => view !== "issues" || !item.pull_request).map((item) => ({
        number: item.number, title: item.title, state: item.state,
        html_url: item.html_url, user: item.user?.login || "",
        updated_at: item.updated_at, body: String(item.body || "").slice(0, 1500)
      }));
    } else {
      return res.status(400).json({ error: "Use view=repositories, or view=issues/pulls with a valid repo=owner/name." });
    }
    return res.status(200).json({ ok: true, view, data, scopes, access: scopes.includes("repo") ? "authorized" : "public-only" });
  } catch (error) {
    const status = error.status || (error.message === "GitHub account is not connected." ? 409 : 403);
    return res.status(status).json({ error: error.message || "GitHub integration unavailable." });
  }
};
