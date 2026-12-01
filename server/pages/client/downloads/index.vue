<template>
  <div>
    <div class="mx-auto max-w-2xl lg:mx-0">
      <h2
        class="mt-2 text-xl font-semibold tracking-tight text-zinc-100 sm:text-3xl"
      >
        {{ $t("download.header") }}
      </h2>
      <p
        class="mt-2 text-pretty text-sm font-medium text-zinc-400 sm:text-md/8"
      >
        {{ $t("download.subheader") }}
      </p>
    </div>

    <div class="mt-8 flex flex-col gap-8">
      <template v-for="os in osOrder" :key="os">
        <section v-if="groups[os]?.length">
          <h3 class="text-base font-semibold text-zinc-100">
            {{ osLabels[os] }}
          </h3>
          <ul class="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <li v-for="file in groups[os]" :key="file.filename">
              <a
                :href="`/api/v1/downloads/${encodeURIComponent(file.filename)}`"
                :download="file.filename"
                class="flex items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 transition-colors duration-150 hover:bg-zinc-800/50"
              >
                <ArrowDownTrayIcon
                  class="size-5 shrink-0 text-zinc-400"
                  aria-hidden="true"
                />
                <div class="min-w-0">
                  <p class="truncate text-sm font-medium text-zinc-100">
                    {{
                      os === "other"
                        ? file.filename
                        : `.${file.format} (${file.arch})`
                    }}
                  </p>
                  <p
                    v-if="'size' in file"
                    class="text-xs font-medium text-zinc-400"
                  >
                    {{ formatBytes(file.size) }}
                  </p>
                </div>
              </a>
            </li>
          </ul>
        </section>
      </template>

      <p
        v-if="downloads.length === 0"
        class="py-8 text-center text-sm text-zinc-400"
      >
        {{ $t("download.noDownloads") }}
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ArrowDownTrayIcon } from "@heroicons/vue/24/outline";
import { formatBytes } from "~/server/internal/utils/files";

// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore pending https://github.com/nitrojs/nitro/issues/2758
const downloads = await $dropFetch("/api/v1/downloads");
const { t } = useI18n();

const osOrder = ["windows", "linux", "macos", "other"] as const;
const osLabels = computed(() => ({
  windows: t("download.os.windows"),
  linux: t("download.os.linux"),
  macos: t("download.os.macos"),
  other: t("download.os.other"),
}));
const groups = computed(() => Object.groupBy(downloads, (file) => file.os));

useHead({
  title: t("download.header"),
});
</script>
