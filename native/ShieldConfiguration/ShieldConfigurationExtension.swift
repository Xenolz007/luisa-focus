// NICHT KOMPILIERT/GETESTET. Persönlicher Sperrbildschirm.
import ManagedSettings
import ManagedSettingsUI
import UIKit

final class ShieldConfigurationExtension: ShieldConfigurationDataSource {
    private let messages = [
        "Luisa, die Reels laufen dir nicht weg. Dein Traum wartet auf dich.",
        "Kleine Schritte machen große Lehrerinnen.",
        "Dein zukünftiges Ich wird dir dafür danken.",
        "Instagram kann warten. Deine Ziele nicht.",
        "Heute Studentin, morgen Lieblingslehrerin.",
    ]
    private func config() -> ShieldConfiguration {
        let end = UserDefaults(suiteName: "group.de.luisa.focus")?.object(forKey: "sessionEnd") as? Date
        let rest = end.map { max(0, Int($0.timeIntervalSinceNow / 60)) }
        return ShieldConfiguration(
            backgroundBlurStyle: .systemUltraThinMaterial,
            backgroundColor: UIColor(red: 0.98, green: 0.97, blue: 0.95, alpha: 1),
            icon: UIImage(systemName: "heart.fill"),
            title: ShieldConfiguration.Label(text: "Fokuszeit ♡", color: UIColor(red: 0.2, green: 0.2, blue: 0.23, alpha: 1)),
            subtitle: ShieldConfiguration.Label(text: messages.randomElement()! + (rest.map { "\nNoch \($0) Min." } ?? ""), color: .darkGray),
            primaryButtonLabel: ShieldConfiguration.Label(text: "Zurück", color: .white),
            primaryButtonBackgroundColor: UIColor(red: 0.37, green: 0.44, blue: 0.35, alpha: 1))
    }
    override func configuration(shielding application: Application) -> ShieldConfiguration { config() }
    override func configuration(shielding application: Application, in category: ActivityCategory) -> ShieldConfiguration { config() }
    override func configuration(shielding webDomain: WebDomain) -> ShieldConfiguration { config() }
    override func configuration(shielding webDomain: WebDomain, in category: ActivityCategory) -> ShieldConfiguration { config() }
}
