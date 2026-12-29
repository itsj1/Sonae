import Foundation

/// Appels à l'API InnerTube de YouTube Music, faits depuis l'iPhone lui-même
/// (donc depuis votre connexion, sans proxy). Portage des réglages de Metrolist.
enum InnerTube {
    static let base = "https://music.youtube.com/youtubei/v1/"
    static let webUserAgent =
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15"

    // Client « visionOS 0.1 » de Metrolist (innertubex) : liens audio directs, sans signature chiffrée.
    static let visionUserAgent =
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_6) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15"
    static let visionClient: [String: Any] = [
        "clientName": "VISIONOS",
        "clientVersion": "0.1",
        "osName": "VISION_OS",
        "osVersion": "1.3",
        "deviceMake": "Apple",
        "deviceModel": "RealityDevice14,1",
        "platform": "MOBILE",
    ]

    struct Failure: LocalizedError {
        let message: String
        /// YouTube demande de confirmer qu'on n'est pas un robot : on n'insiste pas.
        var blocked = false
        var errorDescription: String? { message }
    }

    struct AudioStream {
        let url: URL
        let duration: Double?
    }

    /// Requête POST brute ; `body` est le JSON préparé par l'interface web.
    static func post(_ endpoint: String, body: Data, headers: [String: String] = [:], userAgent: String = webUserAgent) async throws -> Data {
        guard let url = URL(string: base + endpoint + "?prettyPrint=false") else { throw Failure(message: "Adresse invalide") }
        var request = URLRequest(url: url, timeoutInterval: 20)
        request.httpMethod = "POST"
        request.httpBody = body
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.setValue("https://music.youtube.com", forHTTPHeaderField: "Origin")
        request.setValue("https://music.youtube.com/", forHTTPHeaderField: "Referer")
        request.setValue(userAgent, forHTTPHeaderField: "User-Agent")
        for (key, value) in headers { request.setValue(value, forHTTPHeaderField: key) }
        let (data, response) = try await URLSession.shared.data(for: request)
        let status = (response as? HTTPURLResponse)?.statusCode ?? 0
        if status == 429 { throw Failure(message: "YouTube Music a répondu 429", blocked: true) }
        guard (200..<300).contains(status) else { throw Failure(message: "YouTube Music a répondu \(status)") }
        return data
    }

    private static let visitorKey = "sonae.visitorData"

    /// Identifiant visiteur anonyme, requis par le client visionOS.
    static func visitorData(refresh: Bool = false) async -> String? {
        if !refresh, let cached = UserDefaults.standard.string(forKey: visitorKey) { return cached }
        let body: [String: Any] = [
            "context": ["client": ["clientName": "WEB_REMIX", "clientVersion": "1.20251210.03.00"]],
            "browseId": "FEmusic_home",
        ]
        guard let data = try? JSONSerialization.data(withJSONObject: body),
              let response = try? await post("browse", body: data),
              let json = try? JSONSerialization.jsonObject(with: response) as? [String: Any],
              let context = json["responseContext"] as? [String: Any],
              let visitor = context["visitorData"] as? String
        else { return nil }
        UserDefaults.standard.set(visitor, forKey: visitorKey)
        return visitor
    }

    /// Lien audio AAC (itag 140) du titre, lisible par AVPlayer.
    static func audioStream(videoId: String) async throws -> AudioStream {
        if let cached = StreamCache.shared.get(videoId) { return cached }
        let stream: AudioStream
        do {
            stream = try await resolve(videoId: videoId, visitor: await visitorData())
        } catch let failure as Failure where failure.blocked {
            // Vérification anti-robot : réessayer tout de suite ne ferait que la prolonger.
            throw failure
        } catch {
            // Identifiant visiteur périmé : on en redemande un et on réessaie une fois.
            stream = try await resolve(videoId: videoId, visitor: await visitorData(refresh: true))
        }
        StreamCache.shared.set(videoId, stream)
        return stream
    }

    /// Liens déjà obtenus, gardés jusqu'à leur expiration : moins de demandes à YouTube.
    final class StreamCache: @unchecked Sendable {
        static let shared = StreamCache()
        private let lock = NSLock()
        private var entries: [String: (stream: AudioStream, expires: Date)] = [:]

        func get(_ id: String) -> AudioStream? {
            lock.lock(); defer { lock.unlock() }
            guard let entry = entries[id], entry.expires > Date() else { return nil }
            return entry.stream
        }

        func set(_ id: String, _ stream: AudioStream) {
            let query = URLComponents(url: stream.url, resolvingAgainstBaseURL: false)?.queryItems
            guard let raw = query?.first(where: { $0.name == "expire" })?.value, let seconds = Double(raw) else { return }
            lock.lock(); defer { lock.unlock() }
            entries = entries.filter { $0.value.expires > Date() }
            // Marge : le lien doit rester valable pendant toute la durée du titre.
            entries[id] = (stream, Date(timeIntervalSince1970: seconds - 1200))
        }

        func remove(_ id: String) {
            lock.lock(); defer { lock.unlock() }
            entries[id] = nil
        }
    }

    private static func resolve(videoId: String, visitor: String?) async throws -> AudioStream {
        var client = visionClient
        var headers = ["X-YouTube-Client-Name": "101", "X-YouTube-Client-Version": "0.1"]
        if let visitor {
            client["visitorData"] = visitor
            headers["X-Goog-Visitor-Id"] = visitor
        }
        let body: [String: Any] = [
            "context": ["client": client],
            "videoId": videoId,
            "contentCheckOk": true,
            "racyCheckOk": true,
        ]
        let data = try await post("player", body: try JSONSerialization.data(withJSONObject: body), headers: headers, userAgent: visionUserAgent)
        guard let json = try JSONSerialization.jsonObject(with: data) as? [String: Any] else {
            throw Failure(message: "Réponse illisible")
        }
        let playability = json["playabilityStatus"] as? [String: Any]
        let status = playability?["status"] as? String ?? "?"
        guard status == "OK" else {
            let reason = playability?["reason"] as? String ?? ""
            let bot = reason.range(of: "not a bot|robot", options: [.regularExpression, .caseInsensitive]) != nil
            throw Failure(message: "Titre illisible (\(status)) \(reason)", blocked: bot)
        }
        let streaming = json["streamingData"] as? [String: Any]
        let formats = (streaming?["adaptiveFormats"] as? [[String: Any]] ?? []).filter {
            ($0["url"] as? String) != nil && (($0["mimeType"] as? String)?.hasPrefix("audio/mp4") ?? false)
        }
        let chosen = formats.first { ($0["itag"] as? Int) == 140 } ?? formats.first
        guard let link = chosen?["url"] as? String, let url = URL(string: link) else {
            throw Failure(message: "Aucun flux audio compatible")
        }
        // Durée précise du flux choisi (en ms), sinon durée arrondie de la vidéo.
        let details = json["videoDetails"] as? [String: Any]
        let precise = (chosen?["approxDurationMs"] as? String).flatMap(Double.init).map { $0 / 1000 }
        let duration = precise ?? (details?["lengthSeconds"] as? String).flatMap(Double.init)
        return AudioStream(url: url, duration: duration)
    }
}
