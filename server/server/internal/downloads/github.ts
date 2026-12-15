import { type } from "arktype";
import { classify, type ClientFile } from "./classify";

export type RemoteClientFile = ClientFile & { url: string; size: number };

const latestReleases = type({
  draft: "boolean",
  prerelease: "boolean",
  assets: type({
    name: "string",
    browser_download_url: "string",
    size: "number",
  }).array(),
}).array();

const CACHE_TTL = 60 * 60 * 1000;
const RELEASES_URL = "https://api.github.com/repos/Drop-OSS/drop/releases";

let cache: { files: RemoteClientFile[]; at: number } | undefined;

export async function listGithubClients(): Promise<RemoteClientFile[]> {
  if (!cache || cache.at < Date.now() - CACHE_TTL) {
    const response = await fetch(RELEASES_URL, {
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) {
      throw new Error(`GitHub returned ${response.status}`);
    }

    const resJson = await response.json();
    const body = latestReleases(resJson);
    if (body instanceof type.errors) {
      throw new Error(`Unexpected GitHub response: ${body.summary}`);
    }

    const latest = body.find(
      (release) =>
        !release.prerelease &&
        !release.draft &&
        release.assets.some((asset) => classify(asset.name).os !== "other"),
    );

    cache = {
      files: latest
        ? latest.assets.map((asset) => {
            return {
              ...classify(asset.name),
              url: asset.browser_download_url,
              size: asset.size,
            };
          })
        : [],
      at: Date.now(),
    };
  }

  return cache.files;
}
