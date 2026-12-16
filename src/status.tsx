import { updateCommandMetadata } from "@raycast/api";
import { getStoredActiveTailnet, prefs, resolveSelfDevice } from "./api/tscli";
import { deviceLabel, deviceStateLabel, primaryIp, relTime } from "./lib/format";

interface StatusPrefs {
  statusShowHostname?: boolean;
  statusShowIP?: boolean;
  statusShowTailnetName?: boolean;
}

/**
 * COMPARISON #7 — Status (🟡 manifest interval 1m; API-side online state with
 * LastSeen honesty, no local-daemon claim — NFR-3).
 */
export default async function StatusCommand() {
  const p = prefs() as StatusPrefs;
  try {
    const [{ device }, tailnet] = await Promise.all([resolveSelfDevice(), getStoredActiveTailnet()]);
    const parts: string[] = [];
    if (device) {
      parts.push(deviceStateLabel(device));
      if (p.statusShowHostname !== false) parts.unshift(deviceLabel(device));
      if (p.statusShowIP !== false && primaryIp(device)) parts.push(primaryIp(device) as string);
    } else {
      parts.push("Self device not bound — open My Devices and pick this machine");
    }
    if (p.statusShowTailnetName !== false && tailnet) parts.push(tailnet);
    const stale = device?.online ? "" : device?.lastSeen ? ` · seen ${relTime(device.lastSeen)}` : "";
    await updateCommandMetadata({ subtitle: `${parts.join(" · ")}${stale}`.slice(0, 90) });
  } catch (e) {
    const msg = e instanceof Error ? e.message.split("\n")[0] : String(e);
    await updateCommandMetadata({ subtitle: `⚠️ ${msg.slice(0, 80)}` });
  }
}
