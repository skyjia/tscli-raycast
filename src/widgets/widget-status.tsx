import { Action, ActionPanel, Icon, LaunchType, Widget, launchCommand } from "@raycast/api";
import { getStoredActiveTailnet, resolveSelfDevice } from "../api/tscli";
import { deviceLabel, deviceStateLabel, primaryIp, relTime } from "../lib/format";

/**
 * W1 — Tailscale Status widget (🟡, COMPARISON §2): API-side view of this
 * machine. No local-daemon truth (Surge-managed), so it always labels the
 * source and shows LastSeen freshness for honesty (NFR-3).
 */
export default async function StatusWidget() {
  let title = "Tailscale";
  let subtitle = "resolving…";
  let online = false;
  try {
    const [{ device }, tailnet] = await Promise.all([resolveSelfDevice(), getStoredActiveTailnet()]);
    if (device) {
      online = device.online;
      title = `${deviceLabel(device)}${online ? "" : " · offline"}`;
      const ip = primaryIp(device);
      const bits = [deviceStateLabel(device), ip, tailnet ?? "default"].filter(Boolean);
      subtitle = bits.join(" · ") + (device.online ? "" : device.lastSeen ? ` · seen ${relTime(device.lastSeen)}` : "");
    } else {
      title = "Tailscale · not bound";
      subtitle = "Open My Devices and pick this machine";
    }
  } catch (e: any) {
    title = "Tailscale (tscli)";
    subtitle = `⚠️ ${String(e?.message ?? e)
      .split("\n")[0]
      .slice(0, 60)}`;
  }

  return (
    <Widget.Status
      isLoading={false}
      title={title}
      subtitle={subtitle}
      actions={
        <ActionPanel>
          <Action
            title={online ? "Online (API)" : "Offline / Last Seen"}
            icon={online ? Icon.CircleFilled : Icon.Circle}
            onAction={() => launchCommand({ name: "my-devices", type: LaunchType.UserInitiated })}
          />
          <Action
            title="Run Doctor"
            icon={Icon.Wrench}
            onAction={() => launchCommand({ name: "doctor", type: LaunchType.UserInitiated })}
          />
        </ActionPanel>
      }
    />
  );
}
