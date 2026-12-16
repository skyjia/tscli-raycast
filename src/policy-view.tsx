import { Action, ActionPanel, Detail, Icon, List } from "@raycast/api";
import { usePromise } from "@raycast/utils";
import { getPolicyText, prefs } from "./api/tscli";

/**
 * N8 (read) — Tailnet policy / ACL file. `get policy` returns HuJSON **text**
 * (verified), rendered read-only. Editing (`set policy`, whole-file replace) is
 * intentionally deferred to M3 with an archival guard (COMPARISON N8 P3).
 */
export default function PolicyView() {
  const { data, isLoading, error, revalidate } = usePromise(() => getPolicyText(), []);

  if (error) {
    return (
      <List>
        <List.Section title="Policy">
          <List.Item
            title="Failed to load policy"
            subtitle={String(error).split("\n")[0]}
            icon={Icon.ExclamationMark}
            actions={
              <ActionPanel>
                <Action title="Try Again" icon={Icon.ArrowClockwise} onAction={() => void revalidate()} />
              </ActionPanel>
            }
          />
        </List.Section>
      </List>
    );
  }

  if (isLoading) {
    return (
      <List>
        <List.Section title="Policy">
          <List.Item title="Loading policy file…" icon={Icon.ArrowClockwise} />
        </List.Section>
      </List>
    );
  }

  const text = data ?? "";
  const lines = text.split("\n");
  const summary = [
    `${lines.length} lines`,
    /\btagOwners\b/.test(text) ? "has tagOwners" : "no tagOwners",
    /\bacls\b/i.test(text) ? "has acls block" : "no acls block",
  ].join(" · ");

  return (
    <Detail
      markdown={`## Access Control file (HuJSON)\n\n${summary}\n\n\`\`\`jsonl\n${text}\n\`\`\``}
      actions={
        <ActionPanel>
          <Action.CopyToClipboard title="Copy Policy File" content={text} icon={Icon.Clipboard} />
          <Action title="Refresh" icon={Icon.ArrowClockwise} onAction={() => void revalidate()} />
          <Action.OpenInBrowser title="Edit in Admin Console" url={policyAdminURL()} icon={Icon.Globe} />
        </ActionPanel>
      }
    />
  );
}

function policyAdminURL(): string {
  const base = prefs().adminConsoleURL?.trim() || "https://login.tailscale.com/admin/machines";
  return base.replace(/\/machines.*$/, "") + "/access-control";
}
