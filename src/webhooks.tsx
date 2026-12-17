import { Action, ActionPanel, Icon, List } from "@raycast/api";
import { usePromise } from "@raycast/utils";
import { getWebhook, listWebhooks } from "./api/tscli";
import { ErrorList } from "./components/ErrorList";
import { RecordDetail } from "./components/RecordDetail";
import { recordLabel, shortId } from "./lib/format";

/**
 * N10 (read) — tailnet webhooks. `list webhooks` / `get webhook` under
 * `webhooks:read` (batch A, granted). Read-only: create/update/delete/rotate need
 * the batch-B `webhooks` write scope (ungranted) → Admin Console. Verified empty
 * list returns bare `null` (adapter unwraps defensively). Item shape unverified
 * (none configured here) → honest KV detail.
 */
const ADMIN_WEBHOOKS = "https://login.tailscale.com/admin/settings/webhooks";

export default function Webhooks() {
  const { data, isLoading, error, revalidate } = usePromise(() => listWebhooks(), []);
  if (error) return <ErrorList error={error} onRetry={() => void revalidate()} originalTitle="Webhooks" />;
  const items = data ?? [];
  return (
    <List isLoading={isLoading} searchBarPlaceholder="Filter webhooks…">
      <List.Section title={`Webhooks · ${items.length}`}>
        {items.map((w, i) => (
          <List.Item
            key={w.id ?? String(i)}
            title={recordLabel(w)}
            subtitle={w.id ? shortId(w.id) : undefined}
            icon={Icon.Link}
            actions={
              <ActionPanel>
                {w.id && (
                  <Action.Push
                    title="Webhook Detail"
                    icon={Icon.Eye}
                    target={<RecordDetail title="Webhook" id={w.id} fallback={w} fetcher={getWebhook} adminUrl={ADMIN_WEBHOOKS} />}
                  />
                )}
                <Action.OpenInBrowser title="Open in Admin Console" url={ADMIN_WEBHOOKS} icon={Icon.Globe} />
              </ActionPanel>
            }
          />
        ))}
        {items.length === 0 && (
          <List.Item
            title="No webhooks configured"
            subtitle="Create one in the Admin Console (write scope not granted here)"
            icon={Icon.Info}
          />
        )}
      </List.Section>
    </List>
  );
}
