import { Action, ActionPanel, Detail, Form, Icon, List, showHUD } from "@raycast/api";
import { usePromise } from "@raycast/utils";
import { useState } from "react";
import { createAccessKey, listAccessKeys, revokeAccessKey } from "./api/tscli";
import { ErrorList } from "./components/ErrorList";
import { relTime } from "./lib/format";
import { AccessKey } from "./types";

/**
 * N5 — Tailnet access (auth) keys. `auth_keys` read+write is granted.
 * Create is deliberately minimal: description + expiry + ephemeral (default),
 * with an explicit security note; preauthorized/reusable are opt-in.
 */
export default function Keys() {
  const { data, isLoading, error, revalidate } = usePromise(() => listAccessKeys(), []);
  const [justCreated, setJustCreated] = useState<string | undefined>();

  if (error) return <ErrorList error={error} onRetry={() => void revalidate()} originalTitle="Access Keys" />;

  const keys = data ?? [];
  return (
    <List isLoading={isLoading} searchBarPlaceholder="Filter keys…">
      {justCreated && (
        <List.Section title="Newly created — copy now, shown once">
          <List.Item
            title="Auth key created"
            subtitle="Copy the secret; it is not retrievable again"
            icon={Icon.Key}
            accessories={[{ text: justCreated.slice(0, 18) + "…" }]}
            actions={
              <ActionPanel>
                <Action.CopyToClipboard title="Copy Key" content={justCreated} />
                <Action title="Dismiss" icon={Icon.Xmark} onAction={() => setJustCreated(undefined)} />
              </ActionPanel>
            }
          />
        </List.Section>
      )}
      <List.Section title={`Access Keys · ${keys.length}`}>
        {keys.map((k) => (
          <KeyRow key={k.id} k={k} onRevoke={() => void revalidate()} />
        ))}
        {keys.length === 0 && !justCreated && (
          <List.Item title="No auth keys" subtitle="Create an ephemeral key for a one-shot device join." icon={Icon.Info} />
        )}
        <List.Item
          title="Create auth key…"
          icon={Icon.Plus}
          actions={
            <ActionPanel>
              <Action
                title="Create Auth Key"
                onAction={() => (
                  <Form
                    actions={
                      <ActionPanel>
                        <Action.SubmitForm
                          title="Create"
                          onSubmit={async (v: {
                            description: string;
                            expiry: string;
                            ephemeral: boolean;
                            preauthorized: boolean;
                            reusable: boolean;
                            tags: string;
                          }) => {
                            const res = await createAccessKey({
                              description: v.description,
                              expiry: v.expiry || "720h",
                              ephemeral: v.ephemeral,
                              preauthorized: v.preauthorized,
                              reusable: v.reusable,
                              tags: v.tags
                                .split(/[,\s]+/)
                                .map((t) => t.trim())
                                .filter(Boolean),
                            });
                            if (res.secret) {
                              setJustCreated(res.secret);
                              await showHUD("Auth key created — copy it now");
                            } else {
                              await showHUD("Created (secret not surfaced — check admin console)");
                            }
                            void revalidate();
                          }}
                        />
                      </ActionPanel>
                    }
                  >
                    <Form.TextField id="description" title="Description" info="Short label, ≤50 chars" defaultValue="raycast ephemeral" />
                    <Form.TextField id="expiry" title="Expiry" info="Duration like 24h / 720h (default 720h)" defaultValue="720h" />
                    <Form.Checkbox id="ephemeral" label="Ephemeral (device removed on logout)" defaultValue={true} />
                    <Form.Checkbox id="reusable" label="Reusable" defaultValue={false} />
                    <Form.Checkbox id="preauthorized" label="Preauthorized (skip device approval)" defaultValue={false} />
                    <Form.TextField
                      id="tags"
                      title="Tags"
                      info="Space/comma separated, e.g. tag:ci (must be allowed by the key scope)"
                      defaultValue=""
                    />
                  </Form>
                )}
              />
            </ActionPanel>
          }
        />
      </List.Section>
    </List>
  );
}

function KeyRow({ k, onRevoke }: { k: AccessKey; onRevoke: () => void }) {
  const used = relTime(k.lastUsed);
  const subtitle = [
    k.description || "(no description)",
    k.created ? `created ${relTime(k.created)}` : "",
    used ? `used ${used}` : "",
    k.expires ? `expires ${k.expires.slice(0, 10)}` : "no expiry",
  ]
    .filter(Boolean)
    .join(" · ");
  const md = [
    `# ${k.description || k.id}`,
    "",
    `- ID: \`${k.id}\``,
    `- Prefix: ${k.keyPrefix ?? "—"}`,
    `- Mode: ${k.mode ?? "—"}`,
    `- Ephemeral: ${k.ephemeral ?? "?"} · Reusable: ${k.reusable ?? "?"} · Preauthorized: ${k.preauthorized ?? "?"}`,
    `- Tags: ${k.tags?.join(", ") || "—"}`,
    `- Created: ${k.created ?? "—"} · Expires: ${k.expires ?? "—"} · LastUsed: ${k.lastUsed ?? "—"}`,
  ].join("\n");

  return (
    <List.Item
      title={k.description || k.keyPrefix || k.id}
      subtitle={subtitle}
      icon={k.preauthorized ? Icon.Key : Icon.Lock}
      accessories={[{ text: k.ephemeral ? "ephemeral" : "static" }]}
      keywords={[k.keyPrefix ?? "", ...(k.tags ?? [])]}
      actions={
        <ActionPanel>
          <Action.Push title="Key Detail" icon={Icon.Eye} target={<Detail markdown={md} />} />
          {k.keyPrefix && <Action.CopyToClipboard title="Copy Key Prefix" content={k.keyPrefix} icon={Icon.Clipboard} />}
          <Action
            title="Revoke Key"
            icon={Icon.Trash}
            style={Action.Style.Destructive}
            onAction={() => (
              <Form
                actions={
                  <ActionPanel>
                    <Action.SubmitForm
                      title="Confirm Revoke"
                      onSubmit={async () => {
                        await revokeAccessKey(k.id);
                        await showHUD(`Revoked key ${k.id}`);
                        onRevoke();
                      }}
                    />
                  </ActionPanel>
                }
              >
                <Form.Description
                  text={`Revoke auth key ${k.keyPrefix ?? k.id}? Devices that already joined with it are unaffected, but it can no longer authenticate new devices. This cannot be undone.`}
                />
              </Form>
            )}
          />
          <Action.OpenInBrowser title="Open in Admin Console" url="https://login.tailscale.com/admin/settings/keys" icon={Icon.Globe} />
        </ActionPanel>
      }
    />
  );
}
