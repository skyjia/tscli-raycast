import { Action, ActionPanel, Clipboard, Color, Detail, Icon, Image, launchCommand, LaunchType, List, showHUD } from "@raycast/api";
import { usePromise } from "@raycast/utils";
import { dataplaneEnabled, loadDataplane, peerForDevice } from "../api/surge";
import { dataplaneBadge, Device, SurgeDataplane } from "../types";
import { deviceLabel, deviceStateLabel, deviceSubtitle, magicDnsName, primaryIp } from "../lib/format";
import { getDnsConfiguration, prefs, resolveActiveTailnet, setStoredSelfDevice } from "../api/tscli";

function stateIcon(d: Device): Image.ImageLike {
  return d.online ? { source: Icon.CircleFilled, tintColor: Color.Green } : { source: Icon.Circle, tintColor: Color.SecondaryText };
}

function adminURL(): string {
  return prefs().adminConsoleURL?.trim() || "https://login.tailscale.com/admin/machines";
}

function copyName(d: Device): string {
  return deviceLabel(d);
}

/** Shared device list used by devices / my-devices / exit-nodes (COMPARISON #1/#2/#5).
 * FR-B9: when the Surge data-plane opt-in is active, each row also gets a
 * "this machine ↔ device" path badge (P2P / relay), local (Surge) sourced. */
export function DeviceListView(props: { title: string; devices: Device[]; loading?: boolean; emptyMessage?: string; showOwner?: boolean }) {
  const { title, devices, loading, emptyMessage, showOwner } = props;

  const on = dataplaneEnabled();
  // args=[on]: usePromise re-runs when the opt-in flag changes (0-arg fn can't take deps)
  const { data: dp } = usePromise(async (enabled: boolean) => (enabled ? loadDataplane().catch(() => null) : null), [on]);

  return (
    <List isLoading={loading} searchBarPlaceholder="Filter devices…">
      <List.Section title={`${title} · ${devices.length}`}>
        {devices.map((d) => (
          <DeviceRow key={d.id} d={d} showOwner={showOwner} dp={dp ?? undefined} />
        ))}
        {!loading && devices.length === 0 && (
          <List.Item
            title="No devices"
            subtitle={emptyMessage ?? "Nothing matched. Try `Run Doctor` to check tscli credentials and tailnet scope."}
            actions={
              <ActionPanel>
                <Action
                  title="Run Doctor"
                  icon={Icon.Wrench}
                  onAction={() => launchCommand({ name: "doctor", type: LaunchType.UserInitiated })}
                />
              </ActionPanel>
            }
          />
        )}
      </List.Section>
    </List>
  );
}

function DeviceRow({ d, showOwner, dp }: { d: Device; showOwner?: boolean; dp?: SurgeDataplane }) {
  const peer = peerForDevice(dp ?? null, d.id, d.name, d.ips);
  const badge = dataplaneBadge(peer);
  const subtitle = `${deviceSubtitle(d)}${showOwner && d.user ? ` · ${d.user}` : ""}`;
  const ip = primaryIp(d);

  const markdown = () => {
    const rows = [
      `- Hostname: **${d.hostname}**`,
      `- Name: ${d.name}`,
      `- State: ${deviceStateLabel(d)} (API view)`,
      `- Addresses: ${d.ips.join(", ") || "—"}`,
      `- OS: ${d.os ?? "—"}`,
      `- Owner: ${d.user ?? "—"}`,
      `- LastSeen: ${d.lastSeen ?? "—"}`,
      `- Tags: ${d.tags.join(", ") || "—"}`,
      `- Advertises exit node: ${d.advertisesExitNode ? "yes" : "no"}`,
      `- Advertised routes: ${d.advertisedRoutes?.join(", ") || "—"}`,
      `- Enabled routes: ${d.enabledRoutes?.join(", ") || "—"}`,
      `- Key expiry: ${d.keyExpiry ?? "—"}`,
    ];
    const local =
      peer && peer.online
        ? [
            `## Local data-plane (this machine ↔ ${copyName(d)}) · via Surge`,
            `- Path: **${peer.connectionType === "direct" ? "P2P (direct)" : peer.connectionType === "relay" ? "DERP relay" : "unknown"}**${peer.latencyMs ? ` · ${peer.latencyMs}ms` : ""}${peer.connectionType === "relay" && peer.directAddress ? " · P2P ready (upgrades automatically on traffic)" : ""}`,
            peer.directAddress ? `- Direct address: \`${peer.directAddress}\`` : "- Direct address: none established",
            peer.derpRegionCode || peer.derpRegionID ? `- DERP: ${peer.derpRegionCode ?? peer.derpRegionID}` : "- DERP: —",
            `- Handshake: ${peer.handshakeCompleted ? "completed" : "incomplete"} · candidate endpoints: ${peer.candidateEndpoints ?? "—"}`,
          ].join("\n")
        : undefined;
    return (
      `# ${copyName(d)}\n\n${rows.join("\n")}\n\n*Data via tscli / Tailscale API — online state has minute-level lag.*\n` +
      (local ? `\n${local}\n` : "")
    );
  };

  return (
    <List.Item
      title={copyName(d)}
      subtitle={subtitle}
      accessories={badge ? [{ text: badge }, ...(ip ? [{ text: ip }] : [])] : ip ? [{ text: ip }] : undefined}
      icon={stateIcon(d)}
      keywords={[d.os ?? "", d.user ?? "", d.name, ...d.tags, ...d.ips].filter(Boolean)}
      actions={
        <ActionPanel>
          <Action.Push title="Device Detail" icon={Icon.Eye} target={<Detail markdown={markdown()} />} />
          {d.ipv4 && <Action.CopyToClipboard title="Copy IPv4" content={d.ipv4} icon={Icon.Network} />}
          {d.ipv6 && <Action.CopyToClipboard title="Copy IPv6" content={d.ipv6} icon={Icon.Network} />}
          <Action
            title="Copy MagicDNS"
            icon={Icon.Globe}
            onAction={async () => {
              const cfg = await getDnsConfiguration();
              const tailnet = await resolveActiveTailnet();
              const name = magicDnsName(d, cfg.magicDNSRoot, tailnet);
              if (!name) return;
              await Clipboard.copy(name);
            }}
          />
          <Action
            title="Set as This Machine"
            icon={Icon.Person}
            onAction={async () => {
              await setStoredSelfDevice(d.id);
              await showHUD(`${copyName(d)} bound as this machine`);
            }}
          />
          <Action.OpenInBrowser url={adminURL()} title="Open in Admin Console" icon={Icon.Globe} />
        </ActionPanel>
      }
    />
  );
}
