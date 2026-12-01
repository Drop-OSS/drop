import { readdir } from "node:fs/promises";
import type { Dirent } from "node:fs";

import { systemConfig } from "../config/sys-conf";
import { classify, type ClientFile } from "./classify";

export async function listLocalClients(): Promise<ClientFile[]> {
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

  return entries.map((entry) => classify(entry.name));
}
