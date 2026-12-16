import { Action, ActionPanel, Form, Icon, List, showHUD } from "@raycast/api";
import { usePromise } from "@raycast/utils";
import { getDnsDetails, setDnsNameservers, setDnsSearchPaths, setMagicDns, DnsDetails } from "./api/tscli";
import { ErrorList } from "./components/ErrorList";

/**
 * N7 — DNS (tailnet-level). Read overview + MagicDNS toggle + edit nameservers /
 * search paths. Write scope `dns` is granted (docs/API-SCOPES.md §五).
 * Distinct from the ❌ per-device accept-dns (local action, ADR-0004).
 * Mutations call invalidateCache() internally, so revalidate() re-fetches.
 */
export default function Dns() {
  const { data, isLoading, error, revalidate } = usePromise(() => getDnsDetails(), []);
  if (error) return <ErrorList error={error} onRetry={() => void revalidate()} originalTitle="DNS" />;

  const d: DnsDetails = data ?? { nameservers: [], searchPaths: [], splitDNS: {} };

  return (
    <List isLoading={isLoading} searchBarPlaceholder="Filter DNS settings…">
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
                  await setMagicDns(!d.magicDNS);
                  await showHUD(d.magicDNS ? "MagicDNS disabled" : "MagicDNS enabled");
                  void revalidate();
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
          actions={
            <ActionPanel>
              <Action
                title="Edit Nameservers"
                onAction={() => (
                  <Form
                    actions={
                      <ActionPanel>
                        <Action.SubmitForm
                          title="Save Nameservers"
                          onSubmit={async (v: { servers: string }) => {
                            const list = v.servers
                              .split(/[\n,]+/)
                              .map((x) => x.trim())
                              .filter(Boolean);
                            await setDnsNameservers(list);
                            await showHUD(`Saved ${list.length} nameserver(s)`);
                            void revalidate();
                          }}
                        />
                      </ActionPanel>
                    }
                  >
                    <Form.TextArea
                      id="servers"
                      title="Nameservers"
                      info="One per line or comma-separated (IP or DoH https://…). Leave empty to clear the custom list."
                      defaultValue={d.nameservers.join("\n")}
                    />
                  </Form>
                )}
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
          actions={
            <ActionPanel>
              <Action
                title="Edit Search Paths"
                onAction={() => (
                  <Form
                    actions={
                      <ActionPanel>
                        <Action.SubmitForm
                          title="Save Search Paths"
                          onSubmit={async (v: { paths: string }) => {
                            const list = v.paths
                              .split(/[\n,]+/)
                              .map((x) => x.trim())
                              .filter(Boolean);
                            await setDnsSearchPaths(list);
                            await showHUD(`Saved ${list.length} search path(s)`);
                            void revalidate();
                          }}
                        />
                      </ActionPanel>
                    }
                  >
                    <Form.TextArea
                      id="paths"
                      title="Search Paths"
                      info="One per line. Leave empty to clear."
                      defaultValue={d.searchPaths.join("\n")}
                    />
                  </Form>
                )}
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
