// Appended to the disposable simulator checkout's SceneDelegate only.
#if DEBUG && targetEnvironment(simulator)
extension SceneDelegate {
    func observeWebKitTest() {
        guard let webView = (window?.rootViewController as? CAPBridgeViewController)?.webView else {
            DispatchQueue.main.asyncAfter(deadline: .now() + 1) { self.observeWebKitTest() }
            return
        }
        webView.evaluateJavaScript("window.smileWKResult ? JSON.stringify(window.smileWKResult) : null") { value, _ in
            if let json = value as? String {
                let url = FileManager.default.temporaryDirectory.appendingPathComponent("wk-result.json")
                try? Data(json.utf8).write(to: url, options: .atomic)
            } else {
                DispatchQueue.main.asyncAfter(deadline: .now() + 1) { self.observeWebKitTest() }
            }
        }
    }
}
#endif
