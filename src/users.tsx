import { Action, ActionPanel, Detail, Icon, List } from "@raycast/api";
import { usePromise } from "@raycast/utils";
import { getUser, listUsers } from "./api/tscli";
import { ErrorList } from "./components/ErrorList";
import { relTime } from "./lib/format";
import { User } from "./types";

/**
 * N6 (read) — tailnet users. `list users` / `get user` under `users:read`
 * (batch A, granted & verified 2026-12-18). Read-only: delete-user / invite
 * writes need batch-B scopes (intentionally ungranted) and stay in Admin Console.
 * Login names are PII — rendered in memory only, never persisted/logged (NFR-5).
 */
const ADMIN_USERS = "https://login.tailscale.com/admin/users";

export default function Users() {
  const { data, isLoading, error, revalidate } = usePromise(() => listUsers(), []);
  if (error) return <ErrorList error={error} onRetry={() => void revalidate()} originalTitle="Users" />;
  const users = data ?? [];
  return (
    <List isLoading={isLoading} searchBarPlaceholder="Filter users…">
      <List.Section title={`Users · ${users.length}`}>
        {users.map((u) => (
          <List.Item
            key={u.id}
            title={u.displayName || u.loginName || u.id}
            subtitle={[u.role, u.status, `${u.deviceCount ?? 0} device(s)`].filter(Boolean).join(" · ")}
            icon={u.currentlyConnected ? Icon.PersonCircle : Icon.Person}
            accessories={u.currentlyConnected ? [{ text: "connected" }] : undefined}
            keywords={[u.loginName ?? "", u.id]}
            actions={
              <ActionPanel>
                <Action.Push title="User Detail" icon={Icon.Eye} target={<UserDetail userId={u.id} fallback={u} />} />
                {u.loginName && <Action.CopyToClipboard title="Copy Login Name" content={u.loginName} />}
                <Action.OpenInBrowser title="Open in Admin Console" url={ADMIN_USERS} icon={Icon.Globe} />
              </ActionPanel>
            }
          />
        ))}
        {users.length === 0 && <List.Item title="No users" icon={Icon.Info} />}
      </List.Section>
    </List>
  );
}

function UserDetail({ userId, fallback }: { userId: string; fallback: User }) {
  const { data, isLoading, error } = usePromise(() => getUser(userId), []);
  if (error) return <Detail markdown={`## User detail error\n\n\`${String(error)}\``} />;
  const u = data ?? fallback;
  const md = [
    `# ${u.displayName || u.loginName || u.id}`,
    "",
    `- Login: ${u.loginName ?? "—"}`,
    `- ID: \`${u.id}\``,
    `- Role: ${u.role ?? "—"} · Type: ${u.type ?? "—"}`,
    `- Status: ${u.status ?? "—"}`,
    `- Devices: ${u.deviceCount ?? 0}`,
    `- Currently connected: ${u.currentlyConnected ? "yes" : "no"}`,
    `- Last seen: ${u.lastSeen ?? "—"}${u.lastSeen ? ` (${relTime(u.lastSeen)})` : ""}`,
    `- Created: ${u.created ?? "—"}`,
    "",
    "_Data via tscli / Tailscale API._",
  ].join("\n");
  return (
    <Detail
      markdown={isLoading && !data ? `# ${u.id}\n\nLoading…` : md}
      actions={
        <ActionPanel>
          {u.loginName && <Action.CopyToClipboard title="Copy Login Name" content={u.loginName} />}
          <Action.CopyToClipboard title="Copy User ID" content={u.id} />
          <Action.OpenInBrowser title="Open in Admin Console" url={ADMIN_USERS} icon={Icon.Globe} />
        </ActionPanel>
      }
    />
  );
}
