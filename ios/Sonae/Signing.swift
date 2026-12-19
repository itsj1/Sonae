import Foundation

/// Date d'expiration de la signature de l'app (profil « embedded.mobileprovision » ajouté par
/// Sideloadly ou AltStore). Avec un identifiant Apple gratuit, elle est valable 7 jours.
enum Signing {
    static func info() -> [String: Any] {
        guard let url = Bundle.main.url(forResource: "embedded", withExtension: "mobileprovision"),
              let data = try? Data(contentsOf: url),
              let text = String(data: data, encoding: .isoLatin1),
              let start = text.range(of: "<?xml"),
              let end = text.range(of: "</plist>", range: start.upperBound..<text.endIndex),
              let plistData = String(text[start.lowerBound..<end.upperBound]).data(using: .isoLatin1),
              let plist = try? PropertyListSerialization.propertyList(from: plistData, format: nil) as? [String: Any],
              let expires = plist["ExpirationDate"] as? Date
        else { return ["available": false] }

        var result: [String: Any] = [
            "available": true,
            "expires": expires.timeIntervalSince1970 * 1000,
        ]
        if let created = plist["CreationDate"] as? Date { result["created"] = created.timeIntervalSince1970 * 1000 }
        return result
    }
}
