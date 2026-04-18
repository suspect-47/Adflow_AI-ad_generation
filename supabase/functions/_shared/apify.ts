/** Apify REST: actor id in URL uses `username~actor-name`. */

export function actorIdForUrl(actorId: string): string {
  const t = actorId.trim();
  if (t.includes("~")) return t;
  const i = t.indexOf("/");
  if (i === -1) return t;
  return `${t.slice(0, i)}~${t.slice(i + 1)}`;
}

export type ApifyRunResult = {
  rows: Record<string, unknown>[];
  /** Non-empty when the run failed, did not finish, or items endpoint errored. */
  error?: string;
  /** Final run status from Apify (e.g. SUCCEEDED, FAILED, TIMED-OUT). */
  status?: string;
};

/**
 * Run an Apify actor synchronously and return the dataset items.
 * Uses run-sync-get-dataset-items so the call blocks until the run finishes
 * (or hits `waitSecs`). Never throws — returns `{ rows: [], error }` on failure
 * so callers can degrade gracefully and surface diagnostics.
 */
export async function apifyRunDataset(
  token: string,
  actorId: string,
  input: Record<string, unknown>,
  waitSecs: number,
): Promise<ApifyRunResult> {
  const id = actorIdForUrl(actorId);
  const url = `https://api.apify.com/v2/acts/${id}/run-sync-get-dataset-items?waitSecs=${waitSecs}&clean=true&format=json`;

  let runResp: Response;
  try {
    runResp = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(input),
    });
  } catch (e) {
    const msg = `network error calling Apify: ${String(e)}`;
    console.error(msg);
    return { rows: [], error: msg };
  }

  const status = String(runResp.status);

  if (!runResp.ok) {
    const text = await runResp.text().catch(() => "");
    const msg = `actor run failed (${runResp.status}): ${text.slice(0, 240)}`;
    console.error(msg);
    return { rows: [], error: msg, status };
  }

  // Some actors return items inline from run-sync-get-dataset-items;
  // others return the run object with defaultDatasetId we then fetch.
  const ct = runResp.headers.get("content-type") ?? "";
  if (ct.includes("application/json")) {
    const body = await runResp.json().catch(() => null);
    if (Array.isArray(body)) return { rows: body as Record<string, unknown>[], status };

    const datasetId = (body as { data?: { defaultDatasetId?: string } } | null)
      ?.data?.defaultDatasetId;
    if (!datasetId) {
      return { rows: [], error: "no dataset id in run response", status };
    }
    return await fetchDatasetItems(token, datasetId, status);
  }

  // Non-JSON response — try as text and bail.
  const text = await runResp.text().catch(() => "");
  return { rows: [], error: `unexpected content-type: ${ct} body=${text.slice(0, 120)}`, status };
}

async function fetchDatasetItems(
  token: string,
  datasetId: string,
  status: string,
): Promise<ApifyRunResult> {
  const itemsUrl = `https://api.apify.com/v2/datasets/${datasetId}/items?clean=true&format=json`;
  let itemsResp: Response;
  try {
    itemsResp = await fetch(itemsUrl, { headers: { Authorization: `Bearer ${token}` } });
  } catch (e) {
    const msg = `network error reading dataset: ${String(e)}`;
    console.error(msg);
    return { rows: [], error: msg, status };
  }
  if (!itemsResp.ok) {
    const msg = `dataset fetch failed (${itemsResp.status})`;
    console.error(msg);
    return { rows: [], error: msg, status };
  }

  const rowsRaw = await itemsResp.json().catch(() => []);
  const rows = Array.isArray(rowsRaw) ? (rowsRaw as Record<string, unknown>[]) : [];
  return { rows, status };
}
