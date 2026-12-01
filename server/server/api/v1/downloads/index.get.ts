import { listDownloads } from "~/server/internal/downloads";

export default defineEventHandler(async () => {
  return await listDownloads();
});
