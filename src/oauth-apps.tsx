import { Action, ActionPanel, Icon, List } from "@raycast/api";
import { usePromise } from "@raycast/utils";
import { getOAuthApp, listOAuthApps } from "./api/tscli";
import { ErrorList } from "./components/ErrorList";
import { RecordDetail } from "./components/RecordDetail";
import { recordLabel, shortId } from "./lib/format";

/**
 * N11 (read) — tailnet OAuth apps. `list oauth-apps` / `get oauth-app` under
 * `oauth_apps:read` (batch A, granted; verified {oauthApps:[…]} wrapper). Read-only:
 * create/update/delete + token need the batch-B `oauth_apps` write scope
 * (ungranted) → Admin Console. Item shape unverified (none here) → honest KV detail.
 */
const ADMIN_OAUTH = "https://login.tailscale.com/admin/settings/oauth";

export default function OAuthApps() {
  const { data, isLoading, error, revalidate } = usePromise(() => listOAuthApps(), []);
  if (error) return <ErrorList error={error} onRetry={() => void revalidate()} originalTitle="OAuth Apps" />;
  const items = data ?? [];
  return (
    <List isLoading={isLoading} searchBarPlaceholder="Filter OAuth apps…">
      <List.Section title={`OAuth Apps · ${items.length}`}>
        {items.map((a, i) => (
          <List.Item
            key={a.id ?? String(i)}
            title={recordLabel(a)}
            subtitle={a.id ? shortId(a.id) : undefined}
            icon={Icon.AppWindow}
            actions={
              <ActionPanel>
                {a.id && (
                  <Action.Push
                    title="OAuth App Detail"
                    icon={Icon.Eye}
                    target={<RecordDetail title="OAuth App" id={a.id} fallback={a} fetcher={getOAuthApp} adminUrl={ADMIN_OAUTH} />}
                  />
                )}
                <Action.OpenInBrowser title="Open in Admin Console" url={ADMIN_OAUTH} icon={Icon.Globe} />
              </ActionPanel>
            }
          />
        ))}
        {items.length === 0 && (
          <List.Item title="No OAuth apps" subtitle="Create one in the Admin Console (write scope not granted here)" icon={Icon.Info} />
        )}
      </List.Section>
    </List>
  );
}
