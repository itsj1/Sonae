import Foundation
import Network

/// Prévient quand l'iPhone change de réseau (Wi-Fi ↔ 4G/5G) : une limitation de YouTube vise l'adresse
/// du réseau, la pause en cours n'a donc plus lieu d'être sur un autre.
final class NetworkWatch {
    private let monitor = NWPathMonitor()
    private var last: String?
    var onChange: (() -> Void)?

    func start() {
        monitor.pathUpdateHandler = { [weak self] path in
            guard let self, path.status == .satisfied else { return }
            let kind = path.usesInterfaceType(.wifi) ? "wifi" : path.usesInterfaceType(.cellular) ? "cellular" : "other"
            defer { self.last = kind }
            if let last = self.last, last != kind { self.onChange?() }
        }
        monitor.start(queue: .main)
    }

    deinit { monitor.cancel() }
}
