import AVFoundation
import MediaPlayer
import UIKit

/// Lecteur audio natif : continue écran verrouillé, enchaîne seul les titres de la file
/// et affiche les commandes sur l'écran de verrouillage / le Centre de contrôle.
final class NativePlayer: NSObject {
    struct Item: Equatable {
        let id: String
        let title: String
        let artist: String
        let album: String
        let thumb: String
        let duration: Double

        init?(_ dict: [String: Any]) {
            guard let id = dict["id"] as? String else { return nil }
            self.id = id
            title = dict["title"] as? String ?? ""
            artist = dict["artist"] as? String ?? ""
            album = dict["album"] as? String ?? ""
            thumb = dict["thumb"] as? String ?? ""
            duration = (dict["duration"] as? NSNumber)?.doubleValue ?? 0
        }
    }

    /// Événements envoyés à l'interface web (voir window.__sonaeEvent dans player.js).
    var onEvent: (([String: Any]) -> Void)?

    private let player = AVQueuePlayer()
    private var items: [Item] = []
    private var index = 0
    private var repeatMode = "off" // off | all | one
    private var loadToken = UUID()
    private var timeObserver: Any?
    private var observations: [NSKeyValueObservation] = []
    /// Titre suivant déjà inséré dans la file d'AVQueuePlayer (enchaînement sans coupure).
    private var queuedNext: (index: Int, id: String, item: AVPlayerItem)?
    private var itemIds: [ObjectIdentifier: String] = [:]
    /// Durée réelle de chaque titre, donnée par YouTube. L'iPhone estime parfois mal celle du flux
    /// (jusqu'au double) : c'est toujours cette valeur qui fait foi.
    private var itemDurations: [ObjectIdentifier: Double] = [:]
    /// Titre déjà terminé « à la main » (fin atteinte selon la vraie durée).
    private var endedManually: ObjectIdentifier?
    private var artwork: (url: String, image: MPMediaItemArtwork)?
    private var currentDuration: Double = 0

    // Surveillance : relance la lecture si le flux se bloque ou si la fin d'un titre passe inaperçue.
    private var wantsToPlay = false
    private var loading = false
    private var watchdog: Timer?
    private var stallSince: Date?
    private var lastPosition: Double = -1
    private var samePositionSince = Date()
    private var noItemSince: Date?
    private var recoveries = 0
    private var recoveryTrackId: String?
    /// Titres refusés d'affilée : au troisième, on s'arrête au lieu de faire défiler toute la file.
    private var failures = 0
    /// Pas de préparation à l'avance tant que YouTube limite les demandes.
    private var blockedUntil = Date.distantPast
    /// Titre suivant en cours de préparation (évite de le demander plusieurs fois).
    private var preparing: String?

    override init() {
        super.init()
        player.automaticallyWaitsToMinimizeStalling = true
        setupRemoteCommands()

        timeObserver = player.addPeriodicTimeObserver(forInterval: CMTime(seconds: 0.5, preferredTimescale: 600), queue: .main) { [weak self] time in
            guard let self else { return }
            // Durée estimée par l'iPhone : seulement si YouTube n'en a donné aucune.
            if self.currentDuration <= 0, let d = self.player.currentItem?.duration.seconds, d.isFinite, d > 0 {
                self.currentDuration = d
            }
            let position = min(time.seconds, self.currentDuration > 0 ? self.currentDuration : time.seconds)
            self.onEvent?(["type": "time", "position": position, "duration": self.currentDuration,
                           "index": self.index, "id": self.current?.id ?? ""])
            self.checkRealEnd(time.seconds)
        }

        observations.append(player.observe(\.timeControlStatus, options: [.new]) { [weak self] player, _ in
            DispatchQueue.main.async { self?.emitState() }
        })
        observations.append(player.observe(\.currentItem, options: [.new]) { [weak self] _, _ in
            DispatchQueue.main.async { self?.currentItemChanged() }
        })

        NotificationCenter.default.addObserver(self, selector: #selector(itemEnded(_:)), name: .AVPlayerItemDidPlayToEndTime, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(itemFailed(_:)), name: .AVPlayerItemFailedToPlayToEndTime, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(interrupted(_:)), name: AVAudioSession.interruptionNotification, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(routeChanged(_:)), name: AVAudioSession.routeChangeNotification, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(mediaServicesReset), name: AVAudioSession.mediaServicesWereResetNotification, object: nil)

        let timer = Timer(timeInterval: 1, repeats: true) { [weak self] _ in self?.checkHealth() }
        RunLoop.main.add(timer, forMode: .common)
        watchdog = timer
    }

    private var current: Item? { items.indices.contains(index) ? items[index] : nil }

    // MARK: - Commandes venant de l'interface

    func load(items newItems: [Item], index newIndex: Int, start: Double, play: Bool, repeatMode mode: String) {
        items = newItems
        repeatMode = mode
        failures = 0
        guard !newItems.isEmpty else { return stop() }
        playIndex(newIndex, start: start, autoplay: play)
    }

    /// Autre réseau : la limitation de YouTube visait l'adresse du précédent.
    func networkChanged() { blockedUntil = .distantPast }

    /// File vidée : l'interface a pris le relais avec le lecteur officiel de YouTube.
    private func stop() {
        index = 0
        loadToken = UUID()
        wantsToPlay = false
        loading = false
        preparing = nil
        queuedNext = nil
        player.pause()
        player.removeAllItems()
        updateNowPlaying()
    }

    /// File modifiée (ajout, déplacement, radio…) sans changer le titre en cours.
    func update(items newItems: [Item], index newIndex: Int) {
        // L'interface peut avoir un temps de retard (page endormie écran verrouillé) :
        // c'est le titre réellement en lecture qui fait foi, pas l'index reçu.
        let playingId = player.currentItem.flatMap { itemIds[ObjectIdentifier($0)] } ?? current?.id
        var resolved = newIndex
        if let playingId, !(newItems.indices.contains(newIndex) && newItems[newIndex].id == playingId),
           let found = newItems.indices.filter({ newItems[$0].id == playingId }).min(by: { abs($0 - newIndex) < abs($1 - newIndex) }) {
            resolved = found
        }
        items = newItems
        index = resolved
        if resolved != newIndex { sendTrack() }
        if let queued = queuedNext, items.indices.contains(index + 1), items[index + 1].id == queued.id,
           player.items().contains(queued.item) {
            // Le titre suivant n'a pas changé : inutile de redemander son lien.
            queuedNext = (index + 1, queued.id, queued.item)
        } else {
            dropQueuedNext()
            prepareNext()
        }
        updateNowPlaying()
    }

    func setVolume(_ value: Float) {
        player.volume = max(0, min(1, value))
    }

    private func sendTrack() {
        onEvent?(["type": "track", "index": index, "id": current?.id ?? ""])
    }

    func play() {
        wantsToPlay = true
        if player.currentItem == nil, current != nil, !loading { return playIndex(index, start: 0, autoplay: true) }
        activateSession()
        player.play()
    }

    func pause() {
        wantsToPlay = false
        player.pause()
    }

    private func activateSession() {
        let session = AVAudioSession.sharedInstance()
        if session.category != .playback {
            try? session.setCategory(.playback, mode: .default, policy: .longFormAudio)
        }
        try? session.setActive(true)
    }

    func seek(_ seconds: Double) {
        endedManually = nil
        var seconds = max(0, seconds)
        if currentDuration > 1 { seconds = min(seconds, currentDuration - 0.5) }
        player.seek(to: CMTime(seconds: seconds, preferredTimescale: 600), toleranceBefore: .zero, toleranceAfter: .zero) { [weak self] _ in
            self?.updateNowPlaying()
        }
    }

    func setRepeat(_ mode: String) {
        repeatMode = mode
        player.actionAtItemEnd = mode == "one" ? .pause : .advance
        dropQueuedNext()
        prepareNext()
    }

    func next() {
        if index + 1 < items.count {
            playIndex(index + 1, start: 0, autoplay: true)
        } else if repeatMode == "all", !items.isEmpty {
            playIndex(0, start: 0, autoplay: true)
        } else {
            wantsToPlay = false
            onEvent?(["type": "queueEnd"])
        }
    }

    func previous() {
        if player.currentTime().seconds > 4 || index == 0 { seek(0) } else { playIndex(index - 1, start: 0, autoplay: true) }
    }

    // MARK: - Chargement

    private func playIndex(_ newIndex: Int, start: Double, autoplay: Bool) {
        guard items.indices.contains(newIndex) else { return }
        index = newIndex
        let item = items[newIndex]
        let token = UUID()
        loadToken = token
        currentDuration = item.duration
        wantsToPlay = autoplay
        loading = true
        endedManually = nil
        preparing = nil
        resetHealth(keepRecoveries: recoveryTrackId == item.id)
        dropQueuedNext()
        player.pause()
        player.removeAllItems()
        sendTrack()
        onEvent?(["type": "state", "playing": false, "buffering": true])
        updateNowPlaying(elapsed: start)

        Task { [weak self] in
            do {
                let stream = try await InnerTube.audioStream(videoId: item.id)
                await MainActor.run {
                    guard let self, self.loadToken == token else { return }
                    self.loading = false
                    self.failures = 0
                    let playerItem = self.makeItem(stream.url, id: item.id, duration: stream.duration ?? item.duration)
                    if let duration = stream.duration { self.currentDuration = duration }
                    self.player.actionAtItemEnd = self.repeatMode == "one" ? .pause : .advance
                    self.player.insert(playerItem, after: nil)
                    if start > 0 { self.player.seek(to: CMTime(seconds: start, preferredTimescale: 600)) }
                    if autoplay {
                        self.activateSession()
                        self.player.play()
                    }
                    self.updateNowPlaying(elapsed: start)
                    self.prepareNext()
                }
            } catch {
                await MainActor.run {
                    guard let self, self.loadToken == token else { return }
                    self.loading = false
                    let blocked = (error as? InnerTube.Failure)?.blocked ?? false
                    self.failures += 1
                    if blocked || self.failures >= 3 {
                        // On s'arrête ici : enchaîner les titres multiplierait les demandes refusées.
                        if blocked { self.blockedUntil = Date().addingTimeInterval(300) }
                        self.failures = 0
                        self.wantsToPlay = false
                        self.onEvent?(["type": "state", "playing": false, "buffering": false])
                        self.onEvent?(["type": "error", "index": newIndex, "blocked": blocked,
                                       "message": "\(error.localizedDescription) — lecture arrêtée"])
                        return
                    }
                    self.onEvent?(["type": "error", "index": newIndex, "message": "\(error.localizedDescription) — titre suivant"])
                    if autoplay {
                        DispatchQueue.main.asyncAfter(deadline: .now() + 1) { [weak self] in
                            guard let self, self.loadToken == token else { return }
                            self.next()
                        }
                    }
                }
            }
        }
    }

    private func makeItem(_ url: URL, id: String, duration: Double) -> AVPlayerItem {
        let asset = AVURLAsset(url: url, options: [
            "AVURLAssetHTTPHeaderFieldsKey": ["User-Agent": InnerTube.visionUserAgent],
            AVURLAssetPreferPreciseDurationAndTimingKey: true,
        ])
        let item = AVPlayerItem(asset: asset)
        item.preferredForwardBufferDuration = 30
        itemIds[ObjectIdentifier(item)] = id
        if duration > 0 { itemDurations[ObjectIdentifier(item)] = duration }
        return item
    }

    /// Résout et insère le titre suivant pour qu'il démarre sans attendre (même écran verrouillé).
    private func prepareNext() {
        guard repeatMode != "one", queuedNext == nil, !items.isEmpty else { return }
        let nextIndex = index + 1 < items.count ? index + 1 : (repeatMode == "all" ? 0 : -1)
        guard nextIndex >= 0 else { return }
        let nextItem = items[nextIndex]
        guard Date() >= blockedUntil, preparing != nextItem.id else { return }
        preparing = nextItem.id
        let token = loadToken
        Task { [weak self] in
            var stream: InnerTube.AudioStream?
            var blocked = false
            do { stream = try await InnerTube.audioStream(videoId: nextItem.id) } catch {
                blocked = (error as? InnerTube.Failure)?.blocked ?? false
            }
            let result = stream
            let wasBlocked = blocked
            await MainActor.run {
                guard let self else { return }
                if wasBlocked { self.blockedUntil = Date().addingTimeInterval(300) }
                guard self.loadToken == token else { return }
                if self.preparing == nextItem.id { self.preparing = nil }
                // La file a pu bouger pendant la demande : le titre doit toujours être le suivant.
                let nextIndex = self.index + 1 < self.items.count ? self.index + 1 : 0
                guard let stream = result, self.repeatMode != "one", self.queuedNext == nil,
                      self.items.indices.contains(nextIndex), self.items[nextIndex].id == nextItem.id,
                      let currentItem = self.player.currentItem else { return }
                let playerItem = self.makeItem(stream.url, id: nextItem.id, duration: stream.duration ?? nextItem.duration)
                if self.player.canInsert(playerItem, after: currentItem) {
                    self.player.insert(playerItem, after: currentItem)
                    self.queuedNext = (nextIndex, nextItem.id, playerItem)
                }
            }
        }
    }

    private func dropQueuedNext() {
        if let queued = queuedNext, player.items().contains(queued.item) { player.remove(queued.item) }
        queuedNext = nil
    }

    // MARK: - Événements AVPlayer

    private func currentItemChanged() {
        // AVQueuePlayer est passé au titre préparé à l'avance.
        guard let queued = queuedNext, player.currentItem === queued.item else { return }
        queuedNext = nil
        if items.indices.contains(queued.index), items[queued.index].id == queued.id {
            index = queued.index
        } else if let found = items.firstIndex(where: { $0.id == queued.id }) {
            index = found
        }
        currentDuration = itemDurations[ObjectIdentifier(queued.item)] ?? (items.indices.contains(index) ? items[index].duration : 0)
        endedManually = nil
        sendTrack()
        updateNowPlaying(elapsed: 0)
        prepareNext()
    }

    /// Fin du titre selon sa vraie durée : on enchaîne sans attendre la fin (parfois fausse) du flux.
    private func checkRealEnd(_ position: Double) {
        guard currentDuration > 1, position.isFinite, position >= currentDuration - 0.3,
              let item = player.currentItem, endedManually != ObjectIdentifier(item),
              player.timeControlStatus != .paused else { return }
        endedManually = ObjectIdentifier(item)
        if repeatMode == "one" {
            seek(0)
            player.play()
        } else if let queued = queuedNext, player.items().contains(queued.item) {
            player.advanceToNextItem()
        } else {
            next()
        }
    }

    @objc private func itemEnded(_ note: Notification) {
        guard let ended = note.object as? AVPlayerItem, ended === player.currentItem || itemIds[ObjectIdentifier(ended)] == current?.id else { return }
        DispatchQueue.main.async { [weak self] in
            guard let self, self.endedManually != ObjectIdentifier(ended) else { return }
            if self.repeatMode == "one" {
                self.seek(0)
                self.player.play()
            } else if self.queuedNext == nil, self.player.currentItem == nil || self.player.currentItem === ended {
                // Le suivant n'était pas prêt : on le charge maintenant.
                self.next()
            }
        }
    }

    @objc private func itemFailed(_ note: Notification) {
        guard let failed = note.object as? AVPlayerItem else { return }
        DispatchQueue.main.async { [weak self] in
            guard let self, failed === self.player.currentItem else { return }
            // Flux coupé en cours de route (lien expiré, réseau) : reprise au même endroit.
            self.finishOrRecover(atEnd: false, reason: "flux interrompu")
        }
    }

    @objc private func interrupted(_ note: Notification) {
        guard let info = note.userInfo,
              let raw = info[AVAudioSessionInterruptionTypeKey] as? UInt,
              let type = AVAudioSession.InterruptionType(rawValue: raw) else { return }
        DispatchQueue.main.async { [weak self] in
            guard let self else { return }
            if type == .began {
                // Appel, alarme, autre app : iOS met en pause, la surveillance ne doit pas relancer.
                self.wantsToPlay = false
                return
            }
            let options = AVAudioSession.InterruptionOptions(rawValue: info[AVAudioSessionInterruptionOptionKey] as? UInt ?? 0)
            if options.contains(.shouldResume) { self.play() }
        }
    }

    /// Écouteurs débranchés / Bluetooth déconnecté : pause franche plutôt qu'une lecture muette.
    @objc private func routeChanged(_ note: Notification) {
        guard let raw = note.userInfo?[AVAudioSessionRouteChangeReasonKey] as? UInt,
              AVAudioSession.RouteChangeReason(rawValue: raw) == .oldDeviceUnavailable else { return }
        DispatchQueue.main.async { [weak self] in self?.pause() }
    }

    /// Le service audio d'iOS a redémarré : on reconstruit la lecture au même endroit.
    @objc private func mediaServicesReset() {
        DispatchQueue.main.async { [weak self] in
            guard let self, self.current != nil else { return }
            try? AVAudioSession.sharedInstance().setCategory(.playback, mode: .default, policy: .longFormAudio)
            let position = self.player.currentTime().seconds
            self.playIndex(self.index, start: position.isFinite ? position : 0, autoplay: self.wantsToPlay)
        }
    }

    // MARK: - Surveillance

    private func resetHealth(keepRecoveries: Bool) {
        stallSince = nil
        noItemSince = nil
        lastPosition = -1
        samePositionSince = Date()
        if !keepRecoveries {
            recoveries = 0
            recoveryTrackId = current?.id
        }
    }

    /// Vérifiée chaque seconde : flux bloqué, lien expiré, fin de titre ratée.
    private func checkHealth() {
        guard wantsToPlay, !loading, current != nil else {
            stallSince = nil
            noItemSince = nil
            samePositionSince = Date()
            return
        }
        let now = Date()
        let position = player.currentTime().seconds
        let atEnd = currentDuration > 0 && position.isFinite && position >= currentDuration - 1.5

        guard let item = player.currentItem else {
            // Plus rien dans le lecteur alors qu'on devrait jouer.
            let since = noItemSince ?? now
            noItemSince = since
            if now.timeIntervalSince(since) > 3 { finishOrRecover(atEnd: true, reason: "fin du titre") }
            return
        }
        noItemSince = nil

        if item.status == .failed {
            return finishOrRecover(atEnd: false, reason: "lien audio refusé")
        }

        if position.isFinite, abs(position - lastPosition) > 0.2 {
            lastPosition = position
            samePositionSince = now
        }
        let frozenFor = now.timeIntervalSince(samePositionSince)

        switch player.timeControlStatus {
        case .playing:
            stallSince = nil
            if frozenFor > 4 { finishOrRecover(atEnd: atEnd, reason: "lecture figée") }
        case .waitingToPlayAtSpecifiedRate:
            let since = stallSince ?? now
            stallSince = since
            if atEnd, now.timeIntervalSince(since) > 3 { finishOrRecover(atEnd: true, reason: "fin du titre") }
            else if now.timeIntervalSince(since) > 12 { finishOrRecover(atEnd: false, reason: "connexion perdue") }
        case .paused:
            stallSince = nil
            // Fin de titre sans passage au suivant (pause automatique ou notification perdue).
            if atEnd, frozenFor > 3 { finishOrRecover(atEnd: true, reason: "fin du titre") }
        @unknown default:
            break
        }
    }

    private func finishOrRecover(atEnd: Bool, reason: String) {
        resetHealth(keepRecoveries: true)
        if atEnd {
            if repeatMode == "one" {
                seek(0)
                player.play()
            } else {
                next()
            }
            return
        }
        // Reprise au même endroit avec un lien audio neuf (deux essais), sinon titre suivant.
        if recoveries < 2 {
            recoveries += 1
            recoveryTrackId = current?.id
            let position = player.currentTime().seconds
            // Lien refusé ou périmé (changement de réseau, par exemple) : il en faut un neuf.
            if let id = current?.id { InnerTube.StreamCache.shared.remove(id) }
            onEvent?(["type": "error", "index": index, "message": "Reprise de la lecture (\(reason))…"])
            playIndex(index, start: position.isFinite ? max(0, position - 1) : 0, autoplay: true)
        } else {
            onEvent?(["type": "error", "index": index, "message": "Titre illisible (\(reason)) — titre suivant"])
            next()
        }
    }

    private func emitState() {
        let status = player.timeControlStatus
        onEvent?(["type": "state", "playing": status == .playing, "buffering": status == .waitingToPlayAtSpecifiedRate])
        updateNowPlaying()
    }

    // MARK: - Écran de verrouillage

    private func setupRemoteCommands() {
        let center = MPRemoteCommandCenter.shared()
        center.playCommand.addTarget { [weak self] _ in self?.play(); return .success }
        center.pauseCommand.addTarget { [weak self] _ in self?.pause(); return .success }
        center.togglePlayPauseCommand.addTarget { [weak self] _ in
            guard let self else { return .commandFailed }
            self.player.timeControlStatus == .paused ? self.play() : self.pause()
            return .success
        }
        center.nextTrackCommand.addTarget { [weak self] _ in self?.next(); return .success }
        center.previousTrackCommand.addTarget { [weak self] _ in self?.previous(); return .success }
        center.changePlaybackPositionCommand.addTarget { [weak self] event in
            guard let self, let event = event as? MPChangePlaybackPositionCommandEvent else { return .commandFailed }
            self.seek(event.positionTime)
            return .success
        }
    }

    /// `elapsed` : position à afficher quand on vient de changer de titre (l'iPhone peut encore
    /// renvoyer celle du titre précédent pendant un instant).
    private func updateNowPlaying(elapsed: Double? = nil) {
        guard let item = current else {
            MPNowPlayingInfoCenter.default().nowPlayingInfo = nil
            return
        }
        var info: [String: Any] = [
            MPMediaItemPropertyTitle: item.title,
            MPMediaItemPropertyArtist: item.artist,
            MPMediaItemPropertyAlbumTitle: item.album,
            MPMediaItemPropertyPlaybackDuration: currentDuration,
            MPNowPlayingInfoPropertyElapsedPlaybackTime: nowPlayingPosition(elapsed),
            MPNowPlayingInfoPropertyPlaybackRate: player.timeControlStatus == .playing ? 1.0 : 0.0,
        ]
        if let art = artwork, art.url == item.thumb { info[MPMediaItemPropertyArtwork] = art.image } else { loadArtwork(for: item) }
        MPNowPlayingInfoCenter.default().nowPlayingInfo = info
    }

    private func nowPlayingPosition(_ elapsed: Double?) -> Double {
        let t = elapsed ?? player.currentTime().seconds
        guard t.isFinite else { return 0 }
        return currentDuration > 0 ? min(max(0, t), currentDuration) : max(0, t)
    }

    private func loadArtwork(for item: Item) {
        guard let url = URL(string: item.thumb), !item.thumb.isEmpty else { return }
        URLSession.shared.dataTask(with: url) { [weak self] data, _, _ in
            guard let data, let image = UIImage(data: data) else { return }
            DispatchQueue.main.async {
                guard let self, self.current?.thumb == item.thumb else { return }
                self.artwork = (item.thumb, MPMediaItemArtwork(boundsSize: image.size) { _ in image })
                self.updateNowPlaying()
            }
        }.resume()
    }
}
