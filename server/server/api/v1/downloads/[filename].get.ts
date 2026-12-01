import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { join } from "node:path";
import { systemConfig } from "~/server/internal/config/sys-conf";
import { listDownloads } from "~/server/internal/downloads";
import aclManager from "~/server/internal/acls";

export default defineEventHandler(async (h3) => {
  const userId = await aclManager.getUserIdACL(h3, ["read"]);
  if (!userId) throw createError({ statusCode: 403 });

  const filename = getRouterParam(h3, "filename");

  const entry = (await listDownloads()).find(
    (file) => file.filename === filename,
  );

  if (!entry) throw createError({ statusCode: 404 });

  setHeaders(h3, {
    "Content-Type": "application/octet-stream",
    "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(entry.filename)}`,
  });

  switch (entry.source) {
    case "local": {
      const path = join(systemConfig.getClientsFolder(), entry.filename);
      const { size } = await stat(path);

      setHeader(h3, "Content-Length", size);
      return sendStream(h3, createReadStream(path));
    }
    case "github": {
      const response = await fetch(entry.url);
      if (!response.ok || !response.body)
        throw createError({ statusCode: 502 });

      const length = Number(response.headers.get("Content-Length"));
      if (Number.isFinite(length) && length > 0)
        setHeader(h3, "Content-Length", length);
      return sendStream(h3, response.body);
    }
    default:
      throw createError({ statusCode: 500 });
  }
});
