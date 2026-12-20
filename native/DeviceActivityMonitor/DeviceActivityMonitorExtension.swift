// NICHT KOMPILIERT/GETESTET. Hebt Sperren automatisch am Ende der Session auf, auch bei geschlossener App.
import DeviceActivity
import ManagedSettings

final class DeviceActivityMonitorExtension: DeviceActivityMonitor {
    override func intervalDidEnd(for activity: DeviceActivityName) {
        super.intervalDidEnd(for: activity)
        ManagedSettingsStore(named: .init("luisa.focus")).clearAllSettings()
    }
}
