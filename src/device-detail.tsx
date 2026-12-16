import { Action, ActionPanel, Detail, Icon, List } from "@raycast/api";
import { usePromise } from "@raycast/utils";
import { getDeviceByNodeId, getDevicePosture, listDevices, listRoutesForDevice } from "./api/tscli";
import { ErrorList } from "./components/ErrorList";
import { deviceLabel, deviceStateLabel, relTime } from "./lib/format";
import { Device, DeviceRoute } from "./types";

/**
 * N1 — Device detail (read). A dedicated entry that lazily fetches the richer
 * single-device `--all` record plus posture attributes and subnet routes,
 * complementing the inline detail in All Devices.
 */
export default function DeviceDetail() {
  const { data, isLoading, error, revalidate } = usePromise(() => listDevices(), []);
  if (error) return <ErrorList error={error} onRetry={() => void revalidate()} originalTitle="Device Detail" />;

  const devices = data ?? [];
  return (
    <List isLoading={isLoading} searchBarPlaceholder="Choose a device…">
      <List.Section title={`Devices · ${devices.length}`}>
        {devices.map((d) => (
          <List.Item
            key={d.id}
            title={deviceLabel(d)}
            subtitle={`${deviceStateLabel(d)} · ${d.os ?? "?"}`}
            icon={d.online ? Icon.CircleFilled : Icon.Circle}
            keywords={[d.name, d.hostname, ...d.ips]}
            actions={
              <ActionPanel>
                <Action.Push title="Full Detail" icon={Icon.Eye} target={<RichDevice nodeId={d.id} fallback={d} />} />
              </ActionPanel>
            }
          />
        ))}
      </List.Section>
    </List>
  );
}

function RichDevice({ nodeId, fallback }: { nodeId: string; fallback: Device }) {
  const { data, isLoading, error } = usePromise(async () => {
    const [full, posture, routes] = await Promise.all([
      getDeviceByNodeId(nodeId),
      getDevicePosture(nodeId).catch(() => undefined),
      listRoutesForDevice(nodeId).catch(() => [] as DeviceRoute[]),
    ]);
    return { full: full ?? fallback, posture, routes };
  }, []);

  if (error) return <Detail markdown={`## Detail error\n\n\`${String(error)}\``} />;
  if (isLoading || !data) return <Detail markdown={`## ${deviceLabel(fallback)}\n\nLoading…`} />;

  const d = data.full;
  const cc = d.clientConnectivity;
  const postureRows = data.posture
    ? Object.entries(data.posture.attributes).map(([k, v]) => `  - \`${k}\` = ${JSON.stringify(v)}`)
    : ["  (no posture attributes)"];

  const md = [
    `# ${deviceLabel(d)}`,
    "",
    "## Identity",
    `- FQDN: \`${d.name}\``,
    `- Hostname: ${d.hostname}`,
    `- NodeID: \`${d.id}\``,
    `- OS: ${d.os ?? "—"} · Client: ${d.os ?? "—"}`,
    `- Owner: ${d.user ?? "—"}`,
    "",
    "## Status (API)",
    `- ${deviceStateLabel(d)}`,
    `- LastSeen: ${d.lastSeen ?? "—"}${d.lastSeen ? ` (${relTime(d.lastSeen)})` : ""}`,
    `- Key expiry disabled: ${d.keyExpiryDisabled == null ? "?" : d.keyExpiryDisabled ? "yes" : "no"} · Expires: ${d.keyExpiry ?? "—"}`,
    `- Connected-to-control: ${d.connectedToControl ?? d.online}`,
    cc ? `- clientConnectivity: \`${JSON.stringify(cc)}\`` : "",
    "",
    "## Addresses",
    `- Tailscale IPs: ${d.ips.join(", ") || "—"}`,
    `- Subnet routes: ${data.routes.length ? data.routes.map((r) => `${r.prefix}${r.enabled ? "✓" : "…"}`).join(", ") : "none"}`,
    "",
    "## Posture attributes",
    postureRows.join("\n"),
    "",
    "_Data via tscli / Tailscale API — online state has minute-level lag._",
  ]
    .filter(Boolean)
    .join("\n");

  return (
    <Detail
      markdown={md}
      actions={
        <ActionPanel>
          {d.ipv4 && <Action.CopyToClipboard title="Copy IPv4" content={d.ipv4} icon={Icon.Network} />}
          <Action.CopyToClipboard title="Copy FQDN" content={d.name} icon={Icon.Globe} />
          <Action.OpenInBrowser
            title="Open in Admin Console"
            url={`https://login.tailscale.com/admin/machines/${d.id}`}
            icon={Icon.Globe}
          />
        </ActionPanel>
      }
    />
  );
}
