import { Action, ActionPanel, Clipboard, Icon, Widget, showHUD } from "@raycast/api";
import { listDevices } from "../api/tscli";
import { deviceLabel, primaryIp, sortDevices } from "../lib/format";

/**
 * W2 — Tailscale Devices widget (✅, COMPARISON §2): tailnet devices online-first
 * with IPs, up to the widget item cap. Copy IP as the per-item action.
 */
export default async function DevicesWidget() {
  let items: Array<{ label: string; ip?: string; online: boolean; full: string }> = [];
  let errored = false;
  try {
    const devices = sortDevices(await listDevices());
    items = devices.slice(0, 12).map((d) => ({ label: deviceLabel(d), ip: primaryIp(d), online: d.online, full: d.ips.join(", ") }));
  } catch {
    errored = true;
  }

  return (
    <Widget.List isLoading={false} layout="rows">
      {errored ? (
        <Widget.EmptyState title="Tailscale" subtitle="Could not load devices (tscli/API)" />
      ) : items.length === 0 ? (
        <Widget.EmptyState title="Tailscale devices" subtitle="No devices visible to this credential" />
      ) : (
        items.map((it) => (
          <Widget.List.Item
            key={it.label}
            id={it.label}
            title={it.label}
            subtitle={it.online ? "online" : "offline"}
            accessories={it.ip ? [{ text: it.ip }] : []}
            icon={it.online ? Icon.CircleFilled : Icon.Circle}
            actions={
              <ActionPanel>
                {it.full && (
                  <Action
                    title="Copy IP"
                    icon={Icon.Clipboard}
                    onAction={async () => {
                      await Clipboard.copy(it.ip ?? it.full);
                      await showHUD(`Copied ${it.ip ?? it.full}`);
                    }}
                  />
                )}
              </ActionPanel>
            }
          />
        ))
      )}
    </Widget.List>
  );
}
