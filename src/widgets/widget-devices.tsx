import { Action, ActionPanel, Clipboard, Icon, Widget, showHUD } from "@raycast/api";
import { usePromise } from "@raycast/utils";
import { backgroundTtlMs, listDevices } from "../api/tscli";
import { deviceLabel, primaryIp, sortDevices } from "../lib/format";

interface Row {
  label: string;
  ip?: string;
  online: boolean;
  full: string;
}
interface DevicesData {
  errored: boolean;
  items: Row[];
}

async function load(): Promise<DevicesData> {
  try {
    const devices = sortDevices(await listDevices({ ttlMs: backgroundTtlMs() }));
    return {
      errored: false,
      items: devices.slice(0, 12).map((d) => ({ label: deviceLabel(d), ip: primaryIp(d), online: d.online, full: d.ips.join(", ") })),
    };
  } catch {
    return { errored: true, items: [] };
  }
}

/**
 * W2 — Tailscale Devices widget (✅, COMPARISON §2): tailnet devices online-first
 * with IPs, up to the widget item cap. Copy IP as the per-item action.
 * NOTE: must be a sync client component (async widgets trigger the
 * "async Client Component" warning in `ray develop`).
 */
export default function DevicesWidget() {
  const { data, isLoading } = usePromise(load, []);
  const { errored, items } = data ?? { errored: false, items: [] };

  return (
    <Widget.List isLoading={isLoading} layout="rows">
      {errored ? (
        <Widget.EmptyState title="Tailscale" subtitle="Could not load devices (tscli/API)" />
      ) : items.length === 0 ? (
        <Widget.EmptyState title="Tailscale devices" subtitle={isLoading ? "loading…" : "No devices visible to this credential"} />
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
