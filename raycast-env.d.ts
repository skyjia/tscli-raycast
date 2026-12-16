/// <reference types="@raycast/api">

/* 🚧 🚧 🚧
 * This file is auto-generated from the extension's manifest.
 * Do not modify manually. Instead, update the `package.json` file.
 * 🚧 🚧 🚧 */

/* eslint-disable @typescript-eslint/ban-types */

type ExtensionPreferences = {
  /** tscli Path - Path to the tscli binary. Leave empty to find it automatically. */
  "tscliPath"?: string,
  /** Tailnet Override - Always scope API calls to this tailnet (maps to tscli -n). Leave empty to use the tailnet selected in 'Switch Tailnet', falling back to your tscli config. */
  "tailnetOverride"?: string,
  /** Self Device Name - This machine's Tailscale device name (label or FQDN) for Status/Menu Bar. Auto-detected via tailnet IP or name match if empty; set this explicitly when auto-detection is ambiguous (e.g. Surge-managed tunnels hide local IPs). */
  "selfDeviceName"?: string,
  /** Debug Logging - Dump tscli HTTP requests/responses and adapter diagnostics to the extension console. */
  "debugLogging": boolean,
  /** Admin Console URL - URL to the Tailscale Admin Console. */
  "adminConsoleURL": string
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
  /** Arguments passed to the `menubar` command */
  export type Menubar = {}
}

