import { logger } from "~/server/internal/logging";
import { listGithubClients, type RemoteClientFile } from "./github";
import { listLocalClients, type LocalClientFile } from "./local";
import type { ClientFile } from "./classify";

export type DownloadEntry =
  | (LocalClientFile & { source: "local" })
  | (RemoteClientFile & { source: "github" });

function key(file: ClientFile): string {
  return file.os === "other"
    ? file.filename
    : `${file.os}.${file.format}.${file.arch}`;
}

export async function listDownloads(): Promise<DownloadEntry[]> {
  const local = (await listLocalClients()).map((file) => ({
    ...file,
    source: "local" as const,
  }));

  const github = await listGithubClients()
    .then((files) =>
      files.map((file) => ({ ...file, source: "github" as const })),
    )
    .catch((err) => {
      logger.warn({ err }, "Couldn't list GitHub client downloads");
      return [] as DownloadEntry[];
    });

  const clients = new Map<string, DownloadEntry>();
  for (const file of github) clients.set(key(file), file);
  for (const file of local) clients.set(key(file), file);

  return [...clients.values()];
}
