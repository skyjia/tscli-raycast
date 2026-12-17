import { Action, ActionPanel, Form, Icon, LaunchType, List, Toast, launchCommand, popToRoot, showToast, showHUD } from "@raycast/api";
import { usePromise } from "@raycast/utils";
import { DnsDetails, getDnsDetails, setDnsNameservers, setDnsSearchPaths, setMagicDns, writeProtectionStatus } from "./api/tscli";
import { ErrorList } from "./components/ErrorList";

/**
 * N7 — DNS (tailnet-level). Read overview + MagicDNS toggle + edit nameservers /
 * search paths. Write scope `dns` is granted (docs/API-SCOPES.md §五).
 * Distinct from the ❌ per-device accept-dns (local action, ADR-0004).
 * Mutations call invalidateCache() internally, so revalidate() re-fetches.
 * Forms open via `Action.Push` — `Action.onAction` returning a JSX <Form> is a
 * silent no-op (Raycast only calls it as a handler).
 */
function splitList(s: string): string[] {
  return s
    .split(/[\n,]+/)
    .map((x) => x.trim())
    .filter(Boolean);
}

function NameserversForm({ current, onSaved }: { current: string[]; onSaved: () => void }) {
  return (
    <Form
      actions={
        <ActionPanel>
          <Action.SubmitForm
            title="Save Nameservers"
            onSubmit={async (v: { servers: string }) => {
              try {
                const list = splitList(v.servers ?? "");
                await setDnsNameservers(list);
                await showHUD(`Saved ${list.length} nameserver(s)`);
                onSaved();
                popToRoot();
              } catch (e) {
                const msg = e instanceof Error ? e.message.split("\n")[0] : String(e);
                await showToast({ style: Toast.Style.Failure, title: "tscli failed", message: msg.slice(0, 200) });
              }
            }}
          />
        </ActionPanel>
      }
    >
      <Form.TextArea
        id="servers"
        title="Nameservers"
        info="One per line or comma-separated (IP or DoH https://…). Leave empty to clear the custom list."
        defaultValue={current.join("\n")}
      />
    </Form>
  );
}

function SearchPathsForm({ current, onSaved }: { current: string[]; onSaved: () => void }) {
  return (
    <Form
      actions={
        <ActionPanel>
          <Action.SubmitForm
            title="Save Search Paths"
            onSubmit={async (v: { paths: string }) => {
              try {
                const list = splitList(v.paths ?? "");
                await setDnsSearchPaths(list);
                await showHUD(`Saved ${list.length} search path(s)`);
                onSaved();
                popToRoot();
              } catch (e) {
                const msg = e instanceof Error ? e.message.split("\n")[0] : String(e);
                await showToast({ style: Toast.Style.Failure, title: "tscli failed", message: msg.slice(0, 200) });
              }
            }}
          />
        </ActionPanel>
      }
    >
      <Form.TextArea id="paths" title="Search Paths" info="One per line. Leave empty to clear." defaultValue={current.join("\n")} />
    </Form>
  );
}

export default function Dns() {
  const { data, isLoading, error, revalidate } = usePromise(() => getDnsDetails(), []);
  const { data: wp } = usePromise(() => writeProtectionStatus(), []);
  if (error) return <ErrorList error={error} onRetry={() => void revalidate()} originalTitle="DNS" />;

  const d: DnsDetails = data ?? { nameservers: [], searchPaths: [], splitDNS: {} };
  const refresh = () => void revalidate();

  return (
    <List isLoading={isLoading} searchBarPlaceholder="Filter DNS settings…">
      {wp?.on && (
        <List.Section title="Write Protection: ON">
          <List.Item
            title="DNS edits are currently blocked (read-only)"
            subtitle="Turn the guard off in the Write Protection command"
            icon={Icon.Lock}
            actions={
              <ActionPanel>
                <Action
                  title="Open Write Protection"
                  icon={Icon.LockUnlocked}
                  onAction={() => launchCommand({ name: "write-protection", type: LaunchType.UserInitiated })}
                />
              </ActionPanel>
            }
          />
        </List.Section>
      )}
      <List.Section title="MagicDNS">
        <List.Item
          title={d.magicDNS ? "MagicDNS enabled" : "MagicDNS disabled"}
          subtitle="Tailnet-wide setting (not the per-device accept-dns local toggle)"
          icon={d.magicDNS ? Icon.Checkmark : Icon.Circle}
          actions={
            <ActionPanel>
              <Action
                title={d.magicDNS ? "Disable MagicDNS" : "Enable MagicDNS"}
                icon={Icon.Globe}
                onAction={async () => {
                  try {
                    await setMagicDns(!d.magicDNS);
                    await showHUD(d.magicDNS ? "MagicDNS disabled" : "MagicDNS enabled");
                    refresh();
                  } catch (e) {
                    const msg = e instanceof Error ? e.message.split("\n")[0] : String(e);
                    await showToast({ style: Toast.Style.Failure, title: "tscli failed", message: msg.slice(0, 200) });
                  }
                }}
              />
            </ActionPanel>
          }
        />
      </List.Section>
      <List.Section title={`Nameservers · ${d.nameservers.length}`}>
        {d.nameservers.map((ns) => (
          <List.Item key={ns} title={ns} icon={Icon.HardDrive} />
        ))}
        {d.nameservers.length === 0 && (
          <List.Item title="No custom nameservers" subtitle="Using Tailscale default resolution" icon={Icon.Info} />
        )}
        <List.Item
          title="Edit nameservers…"
          icon={Icon.Pencil}
          keywords={["edit", "save", "resolver"]}
          actions={
            <ActionPanel>
              <Action.Push
                title="Edit Nameservers"
                icon={Icon.Pencil}
                target={<NameserversForm current={d.nameservers} onSaved={refresh} />}
              />
            </ActionPanel>
          }
        />
      </List.Section>
      <List.Section title={`Search Paths · ${d.searchPaths.length}`}>
        {d.searchPaths.map((sp) => (
          <List.Item key={sp} title={sp} icon={Icon.Folder} />
        ))}
        {d.searchPaths.length === 0 && <List.Item title="No search paths" icon={Icon.Info} />}
        <List.Item
          title="Edit search paths…"
          icon={Icon.Pencil}
          keywords={["edit", "save", "domain"]}
          actions={
            <ActionPanel>
              <Action.Push
                title="Edit Search Paths"
                icon={Icon.Pencil}
                target={<SearchPathsForm current={d.searchPaths} onSaved={refresh} />}
              />
            </ActionPanel>
          }
        />
      </List.Section>
      <List.Section title={`Split DNS · ${Object.keys(d.splitDNS).length}`}>
        {Object.entries(d.splitDNS).map(([domain, servers]) => (
          <List.Item
            key={domain}
            title={domain}
            subtitle={servers.join(", ")}
            icon={Icon.Branch}
            accessories={[{ text: `${servers.length}` }]}
          />
        ))}
        {Object.keys(d.splitDNS).length === 0 && <List.Item title="No split DNS mappings" icon={Icon.Info} />}
      </List.Section>
    </List>
  );
}
