// NICHT KOMPILIERT/GETESTET – geschrieben ohne Mac/Xcode. Siehe native/README.md.
import Foundation
import FamilyControls
import ManagedSettings
import DeviceActivity

extension ManagedSettingsStore.Name {
    static let focus = Self("luisa.focus")
}
extension DeviceActivityName {
    static let focusSession = Self("luisa.focusSession")
}

/// Gemeinsamer Speicher zwischen App und Extensions (App Group muss in Xcode angelegt werden).
enum Shared {
    static let group = "group.de.luisa.focus"
    static var defaults: UserDefaults { UserDefaults(suiteName: group)! }
    static let selectionKey = "selection"
    static let endKey = "sessionEnd"
}

@MainActor
final class FocusController: ObservableObject {
    @Published var selection = FamilyActivitySelection()
    @Published var authorized = AuthorizationCenter.shared.authorizationStatus == .approved
    private let store = ManagedSettingsStore(named: .focus)
    private let center = DeviceActivityCenter()

    func requestAuthorization() async {
        do {
            try await AuthorizationCenter.shared.requestAuthorization(for: .individual)
            authorized = AuthorizationCenter.shared.authorizationStatus == .approved
        } catch { authorized = false }
    }

    /// Startet eine Session: sperrt ausgewählte Apps/Domains ganz (iOS kann keine Einzelfunktionen wie "nur Reels" sperren)
    /// und plant per DeviceActivity das automatische Ende – auch wenn die App geschlossen ist.
    func start(minutes: Int) throws {
        let end = Date().addingTimeInterval(Double(minutes) * 60)
        Shared.defaults.set(end, forKey: Shared.endKey)
        apply()
        let cal = Calendar.current
        let schedule = DeviceActivitySchedule(
            intervalStart: cal.dateComponents([.hour, .minute, .second], from: Date()),
            intervalEnd: cal.dateComponents([.hour, .minute, .second], from: end),
            repeats: false)
        try center.startMonitoring(.focusSession, during: schedule)
    }

    func apply() {
        store.shield.applications = selection.applicationTokens.isEmpty ? nil : selection.applicationTokens
        store.shield.applicationCategories = selection.categoryTokens.isEmpty ? nil : .specific(selection.categoryTokens)
        store.shield.webDomains = selection.webDomainTokens.isEmpty ? nil : selection.webDomainTokens
    }

    /// Entsperren – immer möglich (Notfall / vorzeitiges Beenden).
    func stop() {
        center.stopMonitoring([.focusSession])
        store.clearAllSettings()
        Shared.defaults.removeObject(forKey: Shared.endKey)
    }
}
