import { listDownloads } from "~/server/internal/downloads";
import aclManager from "~/server/internal/acls";

export default defineEventHandler(async (h3) => {
  const userId = await aclManager.getUserIdACL(h3, ["read"]);
  if (!userId) throw createError({ statusCode: 403 });

  return await listDownloads();
});
