// NICHT KOMPILIERT/GETESTET.
import SwiftUI
import FamilyControls

@main
struct LuisaFocusApp: App {
    @StateObject private var focus = FocusController()
    var body: some Scene {
        WindowGroup { RootView().environmentObject(focus) }
    }
}

struct RootView: View {
    @EnvironmentObject var focus: FocusController
    @State private var picking = false
    @State private var minutes = 25
    var body: some View {
        NavigationStack {
            Form {
                Section("Bildschirmzeit") {
                    if !focus.authorized {
                        Button("Zugriff erlauben") { Task { await focus.requestAuthorization() } }
                        Text("Luisa Focus nutzt Apples Bildschirmzeit, um von dir gewählte Apps während der Fokuszeit abzuschirmen. Nichts verlässt dein Gerät.").font(.footnote)
                    } else {
                        Button("Ablenkende Apps & Websites wählen") { picking = true }
                    }
                }
                Section("Fokuszeit") {
                    Picker("Dauer", selection: $minutes) { ForEach([15, 25, 30, 45, 60, 90, 120, 180], id: \.self) { Text("\($0) Min.").tag($0) } }
                    Button("Lernsession starten") { try? focus.start(minutes: minutes) }.disabled(!focus.authorized)
                    Button("Beenden / Notfall", role: .destructive) { focus.stop() }
                }
            }
            .navigationTitle("Luisa Focus")
            .familyActivityPicker(isPresented: $picking, selection: $focus.selection)
        }
    }
}
