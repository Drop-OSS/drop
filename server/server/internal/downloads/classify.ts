import { extname } from "node:path";

export type Os = "windows" | "linux" | "macos" | "other";
export type Arch = "x86_64" | "arm64";

export interface ClientFile {
  filename: string;
  os: Os;
  format: string;
  arch: Arch;
}

const FORMAT: Record<string, Os> = {
  exe: "windows",
  deb: "linux",
  rpm: "linux",
  flatpak: "linux",
  "pkg.tar.zst": "linux",
  dmg: "macos",
};

export function classify(filename: string): ClientFile {
  const lower = filename.toLowerCase();

  const format =
    Object.keys(FORMAT).find((ext) => lower.endsWith(ext)) ?? extname(lower);
  const arch: Arch = /arm64|aarch64/i.test(lower) ? "arm64" : "x86_64";
  const os = FORMAT[format] ?? "other";

  return {
    filename: filename,
    os: os,
    format: format,
    arch: arch,
  };
}
