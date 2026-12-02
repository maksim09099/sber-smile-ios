import Capacitor
import Vision
import WebKit

final class SmileBridgeController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        super.capacitorDidLoad()
        webView?.configuration.userContentController.addScriptMessageHandler(
            SmileVision(), contentWorld: .page, name: "smileFace")
        addServerAddress()
    }

    // Адрес сервера задаётся вне приложения: Настройки iPhone → Сбер Улыбка. Страница получает его до загрузки.
    private func addServerAddress() {
        let base = (UserDefaults.standard.string(forKey: "apiBase") ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
        guard let url = URL(string: base), let scheme = url.scheme, ["http", "https"].contains(scheme), url.host != nil,
              let data = try? JSONSerialization.data(withJSONObject: ["apiBase": base]),
              let json = String(data: data, encoding: .utf8) else { return }
        webView?.configuration.userContentController.addUserScript(
            WKUserScript(source: "window.SMILE_CONFIG = \(json);", injectionTime: .atDocumentStart, forMainFrameOnly: true))
    }
}

// WKWebView supplies one unmirrored video frame at a time. Vision uses its on-device model.
private final class SmileVision: NSObject, WKScriptMessageHandlerWithReply {
    private let queue = DispatchQueue(label: "com.smilepay.app.face", qos: .userInitiated)

    func userContentController(_ userContentController: WKUserContentController,
                               didReceive message: WKScriptMessage,
                               replyHandler: @escaping (Any?, String?) -> Void) {
        guard message.frameInfo.isMainFrame,
              message.frameInfo.securityOrigin.protocol == "capacitor",
              let encoded = message.body as? String, encoded.count < 1_000_000 else {
            replyHandler(nil, "Invalid local camera frame")
            return
        }
        queue.async {
            autoreleasepool {
                do {
                    guard let data = Data(base64Encoded: encoded) else {
                        throw NSError(domain: "SmileVision", code: 1,
                                      userInfo: [NSLocalizedDescriptionKey: "Invalid JPEG encoding"])
                    }
                    let request = VNDetectFaceLandmarksRequest()
                    #if targetEnvironment(simulator)
                    request.usesCPUOnly = true
                    #endif
                    try VNImageRequestHandler(data: data, orientation: .up, options: [:]).perform([request])
                    let faces = (request.results ?? []).compactMap(Self.describe)
                    DispatchQueue.main.async { replyHandler(faces, nil) }
                } catch {
                    let cause = error as NSError
                    DispatchQueue.main.async { replyHandler(nil, "Vision \(cause.domain)/\(cause.code): \(cause.localizedDescription)") }
                }
            }
        }
    }

    private static func describe(_ face: VNFaceObservation) -> [String: Any]? {
        guard let marks = face.landmarks, let jaw = marks.faceContour, let left = marks.leftEye,
              let right = marks.rightEye, let nose = marks.nose, let lips = marks.outerLips,
              jaw.pointCount > 3, ![left, right, nose, lips].contains(where: { $0.pointCount == 0 })
        else { return nil }
        let box = face.boundingBox
        func imagePoint(_ p: CGPoint) -> [String: Double] {
            ["x": Double(box.minX + p.x * box.width), "y": Double(1 - box.minY - p.y * box.height)]
        }
        func middle(_ region: VNFaceLandmarkRegion2D) -> CGPoint {
            let sum = region.normalizedPoints.reduce(CGPoint.zero) { CGPoint(x: $0.x + $1.x, y: $0.y + $1.y) }
            return CGPoint(x: sum.x / CGFloat(region.pointCount), y: sum.y / CGFloat(region.pointCount))
        }
        let a = middle(left), b = middle(right), n = middle(nose), mouth = middle(lips)
        let eyes = CGPoint(x: (a.x + b.x)/2, y: (a.y + b.y)/2)
        let yaw = Double((n.x - eyes.x) / max(abs(a.x - b.x), 0.05)) * 100
        let pitch = (Double((eyes.y - n.y) / max(eyes.y - mouth.y, 0.05)) - 0.52) * 100
        return ["pose": ["yaw": yaw, "pitch": pitch], "contour": jaw.normalizedPoints.map(imagePoint),
                "features": [a, b, n, mouth].map(imagePoint)]
    }
}
