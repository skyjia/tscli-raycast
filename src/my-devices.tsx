import { Icon, List } from "@raycast/api";
import { usePromise } from "@raycast/utils";
import { listDevices, resolveSelfDevice } from "./api/tscli";
import { DeviceListView } from "./components/DeviceListView";
import { ErrorList } from "./components/ErrorList";
import { deviceLabel, sortDevices } from "./lib/format";

/** COMPARISON #2 — My Devices (🟡 ownership = same tailnet user as this machine). */
export default function MyDevices() {
  const { data, isLoading, error, revalidate } = usePromise(async () => {
    const [self, devices] = await Promise.all([resolveSelfDevice(), listDevices()]);
    return { self, devices };
  }, []);

  if (error) return <ErrorList error={error} onRetry={() => void revalidate()} originalTitle="My Devices" />;

  const self = data?.self;
  if (!self?.device) {
    return (
      <List>
        <List.Section title="My Devices">
          <List.Item
            title="This machine was not found in the tailnet"
            subtitle={`Tried names: ${(self?.candidates ?? []).join(", ") || "—"}. Matching is by device Name/Hostname.`}
            icon={Icon.ExclamationMark}
          />
        </List.Section>
      </List>
    );
  }

  const mine = sortDevices(
    (data?.devices ?? []).filter((d) => (self.device?.user ? d.user === self.device.user : d.id === self.device?.id)),
  );
  return <DeviceListView title={`My Devices (${deviceLabel(self.device)})`} devices={mine} loading={isLoading} />;
}
