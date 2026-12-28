/// <reference types="@raycast/api">

/* 🚧 🚧 🚧
 * This file is auto-generated from the extension's manifest.
 * Do not modify manually. Instead, update the `package.json` file.
 * 🚧 🚧 🚧 */

/* eslint-disable @typescript-eslint/ban-types */

type ExtensionPreferences = {
  /** tscli Path - Path to the tscli binary. A leading ~ is expanded to your home dir. Leave empty to find it automatically. */
  "tscliPath"?: string,
  /** Tailnet Override - Always scope API calls to this tailnet (maps to tscli -n). Leave empty to use the tailnet selected in 'Switch Tailnet', falling back to your tscli config. */
  "tailnetOverride"?: string,
  /** Self Device Name - This machine's Tailscale device name (label or FQDN) for Status/Menu Bar. Auto-detected via tailnet IP or name match if empty; set this explicitly when auto-detection is ambiguous (e.g. Surge-managed tunnels hide local IPs). */
  "selfDeviceName"?: string,
  /** SSH User - Username prepended to Copy SSH / Copy Mosh commands (ssh <user>@<ip>). Leave empty to copy bare ssh <ip> / mosh <ip>. */
  "sshUser"?: string,
  /** Background Refresh Interval - Target API refresh cadence for Status, Menu Bar and Widgets (drives the adapter cache TTL). Widgets re-render every 1m but self-pull at most every 2m (floor); foreground commands update widget cards on the next render tick. Longer values reduce API calls; shorter values only speed up the Menu Bar (its process stays alive). */
  "refreshInterval": "10s" | "30s" | "1m" | "5m" | "10m" | "30m" | "1h",
  /** Write Protection - When on, all write-type Tailscale API calls (create/revoke keys, DNS edits, future device & policy writes) are blocked in the adapter. Use the Toggle Write Protection command to override at runtime; the override persists until reset. */
  "writeProtection": boolean,
  /** Debug Logging - Log tscli command arguments and adapter cache/diagnostic events to the extension console. Never logs credentials or HTTP bodies. */
  "debugLogging": boolean,
  /** Admin Console URL - URL to the Tailscale Admin Console. */
  "adminConsoleURL": string,
  /** Surge Data-Plane (Optional) - Read-only enhancement: shows whether each peer connects point-to-point or via DERP relay from THIS machine's perspective, via Surge's embedded Tailscale runtime. Requires Surge for macOS with CLI/external control enabled. When unchecked, nothing is probed and no data-plane UI appears. */
  "surgeDataplaneEnabled": boolean,
  /** surge-cli Path - Path to the surge-cli binary. A leading ~ is expanded to your home dir. Leave empty to find it automatically (app-bundled path first). */
  "surgeCliPath"?: string
}

/** Preferences accessible in all the extension's commands */
declare type Preferences = ExtensionPreferences

declare namespace Preferences {
  /** Preferences accessible in the `devices` command */
  export type Devices = ExtensionPreferences & {}
  /** Preferences accessible in the `my-devices` command */
  export type MyDevices = ExtensionPreferences & {}
  /** Preferences accessible in the `services` command */
  export type Services = ExtensionPreferences & {}
  /** Preferences accessible in the `switch-tailnet` command */
  export type SwitchTailnet = ExtensionPreferences & {}
  /** Preferences accessible in the `exit-nodes` command */
  export type ExitNodes = ExtensionPreferences & {}
  /** Preferences accessible in the `admin-console` command */
  export type AdminConsole = ExtensionPreferences & {}
  /** Preferences accessible in the `status` command */
  export type Status = ExtensionPreferences & {
  /** Status Display - Show the device hostname in the menu bar subtitle */
  "statusShowHostname": boolean,
  /** undefined - Show the Tailscale IP address in the menu bar subtitle */
  "statusShowIP": boolean,
  /** undefined - Show your tailnet name in the menu bar subtitle */
  "statusShowTailnetName": boolean
}
  /** Preferences accessible in the `doctor` command */
  export type Doctor = ExtensionPreferences & {}
  /** Preferences accessible in the `device-detail` command */
  export type DeviceDetail = ExtensionPreferences & {}
  /** Preferences accessible in the `device-approval` command */
  export type DeviceApproval = ExtensionPreferences & {}
  /** Preferences accessible in the `subnet-routes` command */
  export type SubnetRoutes = ExtensionPreferences & {}
  /** Preferences accessible in the `dns` command */
  export type Dns = ExtensionPreferences & {}
  /** Preferences accessible in the `keys` command */
  export type Keys = ExtensionPreferences & {}
  /** Preferences accessible in the `policy-view` command */
  export type PolicyView = ExtensionPreferences & {}
  /** Preferences accessible in the `tailnet-info` command */
  export type TailnetInfo = ExtensionPreferences & {}
  /** Preferences accessible in the `contacts-view` command */
  export type ContactsView = ExtensionPreferences & {}
  /** Preferences accessible in the `users` command */
  export type Users = ExtensionPreferences & {}
  /** Preferences accessible in the `webhooks` command */
  export type Webhooks = ExtensionPreferences & {}
  /** Preferences accessible in the `oauth-apps` command */
  export type OauthApps = ExtensionPreferences & {}
  /** Preferences accessible in the `write-protection` command */
  export type WriteProtection = ExtensionPreferences & {}
  /** Preferences accessible in the `device-cleanup` command */
  export type DeviceCleanup = ExtensionPreferences & {}
  /** Preferences accessible in the `report-issue` command */
  export type ReportIssue = ExtensionPreferences & {}
  /** Preferences accessible in the `menubar` command */
  export type Menubar = ExtensionPreferences & {
  /** Menu Bar Display - Show your device hostname next to the menu bar icon */
  "menubarShowHostname": boolean,
  /** undefined - Show your Tailscale IP next to the menu bar icon */
  "menubarShowIP": boolean,
  /** undefined - Show your tailnet name next to the menu bar icon */
  "menubarShowTailnetName": boolean,
  /** Menu Bar Icon - Choose the icon to show in the menu bar */
  "menubarIconStyle": "tscli_logo" | "status_dot"
}
}

declare namespace Preferences {
  namespace Widgets {
    export type WidgetStatus = ExtensionPreferences & {}
    export type WidgetDevices = ExtensionPreferences & {}
  }
}

declare namespace Arguments {
  /** Arguments passed to the `devices` command */
  export type Devices = {}
  /** Arguments passed to the `my-devices` command */
  export type MyDevices = {}
  /** Arguments passed to the `services` command */
  export type Services = {}
  /** Arguments passed to the `switch-tailnet` command */
  export type SwitchTailnet = {}
  /** Arguments passed to the `exit-nodes` command */
  export type ExitNodes = {}
  /** Arguments passed to the `admin-console` command */
  export type AdminConsole = {}
  /** Arguments passed to the `status` command */
  export type Status = {}
  /** Arguments passed to the `doctor` command */
  export type Doctor = {}
  /** Arguments passed to the `device-detail` command */
  export type DeviceDetail = {}
  /** Arguments passed to the `device-approval` command */
  export type DeviceApproval = {}
  /** Arguments passed to the `subnet-routes` command */
  export type SubnetRoutes = {}
  /** Arguments passed to the `dns` command */
  export type Dns = {}
  /** Arguments passed to the `keys` command */
  export type Keys = {}
  /** Arguments passed to the `policy-view` command */
  export type PolicyView = {}
  /** Arguments passed to the `tailnet-info` command */
  export type TailnetInfo = {}
  /** Arguments passed to the `contacts-view` command */
  export type ContactsView = {}
  /** Arguments passed to the `users` command */
  export type Users = {}
  /** Arguments passed to the `webhooks` command */
  export type Webhooks = {}
  /** Arguments passed to the `oauth-apps` command */
  export type OauthApps = {}
  /** Arguments passed to the `write-protection` command */
  export type WriteProtection = {}
  /** Arguments passed to the `device-cleanup` command */
  export type DeviceCleanup = {}
  /** Arguments passed to the `report-issue` command */
  export type ReportIssue = {}
  /** Arguments passed to the `menubar` command */
  export type Menubar = {}
}

