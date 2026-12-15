import { readdir, stat } from "node:fs/promises";
import { join } from "node:path";
import type { Dirent } from "node:fs";

import { systemConfig } from "../config/sys-conf";
import { classify, type ClientFile } from "./classify";

export type LocalClientFile = ClientFile & { size: number };

export async function listLocalClients(): Promise<LocalClientFile[]> {
  const folder = systemConfig.getClientsFolder();
  let entries: Dirent[];

  try {
    entries = await readdir(folder, { withFileTypes: true });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }

  entries = entries.filter(
    (entry) => entry.isFile() && !entry.name.startsWith("."),
  );

  const files = await Promise.all(
    entries.map(async (entry) => {
      try {
        const { size } = await stat(join(folder, entry.name));
        return { ...classify(entry.name), size };
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT")
          return undefined;
        throw error;
      }
    }),
  );

  return files.filter((file) => file !== undefined);
}
