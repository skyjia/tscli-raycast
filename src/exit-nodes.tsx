import { usePromise } from "@raycast/utils";
import { listDevices } from "./api/tscli";
import { DeviceListView } from "./components/DeviceListView";
import { ErrorList } from "./components/ErrorList";
import { sortDevices } from "./lib/format";
import { isMullvad } from "./types";

/**
 * COMPARISON #5 — Exit Nodes (🟡 read-only view; enabling an exit node is a
 * local-daemon action that the Tailscale API does not expose — ADR-0004).
 */
export default function ExitNodes() {
  const { data, isLoading, error, revalidate } = usePromise(() => listDevices(), []);

  if (error) return <ErrorList error={error} onRetry={() => void revalidate()} originalTitle="Exit Nodes" />;

  const nodes = sortDevices((data ?? []).filter((d) => d.advertisesExitNode && !isMullvad(d)));
  return (
    <DeviceListView
      title="Exit Nodes (view only — enable in your client/Surge)"
      devices={nodes}
      loading={isLoading}
      showOwner
      emptyMessage="No tailnet device advertises an exit node (AdvertisesExitNode=false everywhere)."
    />
  );
}
