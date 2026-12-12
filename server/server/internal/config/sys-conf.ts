import normalizeUrl from "normalize-url";

class SystemConfig {
  private libraryFolder = process.env.LIBRARY ?? "./.data/library";
  private dataFolder = process.env.DATA ?? "./.data/data";
  private clientsFolder = process.env.CLIENTS ?? "./.data/clients";

  private metadataTimeout = parseInt(process.env.METADATA_TIMEOUT ?? "5000");

  // Opt-in: the LaunchBox metadata archive is ~109MB compressed and needs a
  // local index to be queryable. Unset means the provider stays disabled
  // rather than downloading the archive mid-search.
  private launchboxIndexDir = process.env.LAUNCHBOX_INDEX_DIR;

  private externalUrl = normalizeUrl(
    process.env.EXTERNAL_URL ?? "http://localhost:3000",
    { stripWWW: false },
  );
  private dropVersion: string;
  private gitRef: string;
  private oidcRequireHttps;
  private oidcPkce;

  private checkForUpdates = getUpdateCheckConfig();

  constructor() {
    // get drop version and git ref from nuxt config
    const config = useRuntimeConfig();
    this.dropVersion = config.dropVersion;
    this.gitRef = config.gitRef;

    const oidcRequireHttps = process.env.OIDC_REQUIRE_HTTPS as
      | string
      | undefined;

    // default to true if not set
    this.oidcRequireHttps =
      oidcRequireHttps !== undefined &&
      oidcRequireHttps.toLocaleLowerCase() === "false"
        ? false
        : true;

    this.oidcPkce = process.env.OIDC_PKCE?.toLocaleLowerCase() !== "false";
  }

  getLibraryFolder() {
    return this.libraryFolder;
  }

  getDataFolder() {
    return this.dataFolder;
  }

  getClientsFolder() {
    return this.clientsFolder;
  }

  getMetadataTimeout() {
    return this.metadataTimeout;
  }

  getLaunchboxIndexDir() {
    return this.launchboxIndexDir;
  }

  getDropVersion() {
    return this.dropVersion;
  }

  getGitRef() {
    return this.gitRef;
  }

  shouldCheckForUpdates() {
    return this.checkForUpdates;
  }

  getExternalUrl() {
    return this.externalUrl;
  }

  // if oidc should require https for endpoints
  shouldOidcRequireHttps() {
    return this.oidcRequireHttps;
  }

  shouldOidcUsePkce() {
    return this.oidcPkce;
  }
}

export const systemConfig = new SystemConfig();

/**
 * Gets the configuration for checking updates based on various conditions
 * @returns true if updates should be checked, false otherwise.
 */
function getUpdateCheckConfig(): boolean {
  const envCheckUpdates = process.env.CHECK_FOR_UPDATES;

  // Check environment variable
  if (envCheckUpdates !== undefined) {
    // if explicitly set to true or false, return that value
    if (envCheckUpdates.toLocaleLowerCase() === "true") {
      return true;
    } else if (envCheckUpdates.toLocaleLowerCase() === "false") {
      return false;
    }
  } else if (process.env.NODE_ENV === "production") {
    // default to true in production
    return true;
  }

  return false;
}
