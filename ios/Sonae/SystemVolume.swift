import AVFoundation
import MediaPlayer
import UIKit

/// Volume de l'iPhone, relié à la barre de volume de Sonae :
/// les boutons de l'iPhone déplacent la barre, et la barre règle le volume de l'iPhone.
final class SystemVolume {
    // iOS ne permet de régler le volume de l'appareil que par le curseur d'un MPVolumeView.
    // Celui-ci reste invisible ; tant qu'il est dans la fenêtre, la bulle de volume d'iOS ne s'affiche pas,
    // c'est la barre de Sonae qui montre le niveau.
    private let volumeView = MPVolumeView(frame: CGRect(x: -1000, y: -1000, width: 120, height: 40))
    private var observation: NSKeyValueObservation?
    var onChange: ((Float) -> Void)?

    func attach(to view: UIView) {
        volumeView.alpha = 0.01
        volumeView.isUserInteractionEnabled = false
        view.addSubview(volumeView)
        let session = AVAudioSession.sharedInstance()
        // La session doit être active pour suivre les boutons de volume.
        // « Ambient » au lancement : ne coupe pas la musique d'une autre app ; la lecture passe ensuite en « playback ».
        if session.category != .playback {
            try? session.setCategory(.ambient, options: [.mixWithOthers])
        }
        try? session.setActive(true)
        observation = session.observe(\.outputVolume, options: [.new]) { [weak self] _, change in
            guard let value = change.newValue else { return }
            DispatchQueue.main.async { self?.onChange?(value) }
        }
    }

    var current: Float { AVAudioSession.sharedInstance().outputVolume }

    func set(_ value: Float) {
        let v = max(0, min(1, value))
        guard let slider = volumeView.subviews.compactMap({ $0 as? UISlider }).first else { return }
        slider.setValue(v, animated: false)
        slider.sendActions(for: .valueChanged)
    }
}
