<template>
  <div class="w-full px-4 py-10 sm:px-6 lg:px-12 xl:px-48">
    <div class="max-w-2xl">
      <h1
        class="font-display text-3xl font-bold tracking-tight text-zinc-100 sm:text-4xl"
      >
        {{ $t("download.header") }}
      </h1>
      <p class="mt-3 text-pretty text-base text-zinc-400">
        {{ $t("download.subheader") }}
      </p>
    </div>

    <div class="mt-12 flex flex-col gap-10">
      <template v-for="os in orderedOs" :key="os">
        <section v-if="groups[os]?.length">
          <div class="flex items-center gap-3">
            <h2
              :class="[
                os === recommendedOs ? 'text-zinc-100' : 'text-zinc-500',
                'font-display text-sm font-semibold uppercase tracking-wide',
              ]"
            >
              {{ osLabels[os] }}
            </h2>
            <span
              v-if="os === recommendedOs"
              class="inline-flex items-center rounded-md bg-blue-400/10 px-2 py-1 text-xs font-medium text-blue-400 ring-1 ring-inset ring-blue-400/20"
            >
              {{ $t("download.recommended") }}
            </span>
          </div>
          <ul
            class="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4"
          >
            <li v-for="file in groups[os]" :key="file.filename">
              <a
                :href="`/api/v1/downloads/${encodeURIComponent(file.filename)}`"
                :download="file.filename"
                :class="[
                  isRecommended(file)
                    ? 'ring-blue-600'
                    : 'ring-zinc-800 hover:ring-blue-600/60',
                  'group flex h-full items-center gap-4 rounded-xl bg-zinc-800/50 p-4 ring-1 transition-all duration-200 hover:bg-zinc-800',
                ]"
              >
                <div
                  :class="[
                    isRecommended(file)
                      ? 'bg-blue-600 text-white'
                      : 'bg-zinc-900 text-zinc-400 group-hover:bg-blue-600 group-hover:text-white',
                    'flex size-10 shrink-0 items-center justify-center rounded-lg transition-colors duration-200',
                  ]"
                >
                  <ArrowDownTrayIcon class="size-5" aria-hidden="true" />
                </div>
                <div class="min-w-0 grow">
                  <p class="truncate text-sm font-semibold text-zinc-100">
                    {{ os === "other" ? file.filename : `.${file.format}` }}
                    <span
                      v-if="formatHints[file.format] && os !== 'other'"
                      class="ml-1 font-normal text-zinc-400"
                    >
                      {{ formatHints[file.format] }}
                    </span>
                  </p>
                  <p class="mt-0.5 text-xs text-zinc-400">
                    {{ details(file) }}
                  </p>
                </div>
              </a>
            </li>
          </ul>
        </section>
      </template>

      <p
        v-if="downloads.length === 0"
        class="rounded-xl bg-zinc-800/50 py-12 text-center text-sm text-zinc-400 ring-1 ring-zinc-800"
      >
        {{ $t("download.noDownloads") }}
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ArrowDownTrayIcon } from "@heroicons/vue/24/outline";
import { formatBytes } from "~/server/internal/utils/files";
import type { Arch, Os } from "~/server/internal/downloads/classify";

// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore pending https://github.com/nitrojs/nitro/issues/2758
const downloads = await $dropFetch("/api/v1/downloads");
const { t } = useI18n();

const osOrder = ["windows", "linux", "macos", "other"] as const;

const recommendedOs = ref<Os | undefined>(undefined);
const recommendedArch = ref<Arch | undefined>(undefined);

interface UserAgentData {
  platform: string;
  getHighEntropyValues(hints: string[]): Promise<{ architecture?: string }>;
}

function osFromString(value: string): Os | undefined {
  if (/Windows/.test(value)) return "windows";
  if (/Macintosh|macOS/.test(value)) return "macos";
  if (/Linux|X11/.test(value)) return "linux";
  return undefined;
}

async function detectArch(
  uaData: UserAgentData | undefined,
  os: Os,
): Promise<Arch | undefined> {
  if (uaData) {
    const { architecture } = await uaData
      .getHighEntropyValues(["architecture"])
      .catch(() => ({ architecture: undefined }));
    if (architecture === "arm") return "arm64";
    if (architecture === "x86") return "x86_64";
    return undefined;
  }
  if (os !== "linux") return undefined;
  if (/aarch64|arm64/i.test(navigator.userAgent)) return "arm64";
  if (/x86_64|amd64/i.test(navigator.userAgent)) return "x86_64";
  return undefined;
}

onMounted(async () => {
  if (/android/i.test(navigator.userAgent)) return;

  const uaData = (navigator as Navigator & { userAgentData?: UserAgentData })
    .userAgentData;
  const os = osFromString(uaData?.platform || navigator.userAgent);
  recommendedOs.value = os;
  if (os) recommendedArch.value = await detectArch(uaData, os);
});

const orderedOs = computed(() =>
  recommendedOs.value
    ? [
        recommendedOs.value,
        ...osOrder.filter((os) => os !== recommendedOs.value),
      ]
    : osOrder,
);

function isRecommended(file: (typeof downloads)[number]): boolean {
  return (
    file.os === recommendedOs.value &&
    recommendedArch.value !== undefined &&
    file.arch === recommendedArch.value
  );
}
const osLabels = computed(() => ({
  windows: t("download.os.windows"),
  linux: t("download.os.linux"),
  macos: t("download.os.macos"),
  other: t("download.os.other"),
}));

const formatHints = computed<Record<string, string>>(() => ({
  deb: t("download.format.deb"),
  rpm: t("download.format.rpm"),
  flatpak: t("download.format.flatpak"),
  "pkg.tar.zst": t("download.format.pacman"),
}));

function archLabel(file: (typeof downloads)[number]): string {
  if (file.os === "macos") {
    return file.arch === "arm64"
      ? t("download.arch.appleSilicon")
      : t("download.arch.intel");
  }
  return file.arch === "arm64"
    ? t("download.arch.arm")
    : t("download.arch.x64");
}

const archRank = (arch: Arch) =>
  arch === (recommendedArch.value ?? "x86_64") ? 0 : 1;
const groups = computed(() =>
  Object.groupBy(
    [...downloads].sort(
      (a, b) =>
        archRank(a.arch) - archRank(b.arch) || a.format.localeCompare(b.format),
    ),
    (file) => file.os,
  ),
);

function details(file: (typeof downloads)[number]): string {
  const parts: string[] = [];
  if (file.os !== "other") parts.push(archLabel(file));
  if ("size" in file) parts.push(formatBytes(file.size));
  return parts.join(" · ");
}

useHead({
  title: t("download.header"),
});
</script>
