import Foundation
import Network

/// Gives the packaged game a stable, private origin for modules and WebKit storage.
final class GameServer {
    static let port: UInt16 = 49573
    static let authority = "127.0.0.1:\(port)"
    static let origin = URL(string: "http://\(authority)/")!

    private static let contentTypes = [
        "html": "text/html; charset=utf-8",
        "css": "text/css; charset=utf-8",
        "js": "text/javascript; charset=utf-8",
        "mjs": "text/javascript; charset=utf-8",
        "json": "application/json",
        "webmanifest": "application/manifest+json",
        "png": "image/png",
        "jpg": "image/jpeg",
        "jpeg": "image/jpeg",
        "webp": "image/webp",
        "avif": "image/avif",
        "svg": "image/svg+xml",
        "ico": "image/x-icon",
        "txt": "text/plain; charset=utf-8",
        "woff": "font/woff",
        "woff2": "font/woff2",
        "mp3": "audio/mpeg",
        "wav": "audio/wav"
    ]

    private let resources: URL
    private let listener: NWListener
    private let queue = DispatchQueue(label: "app.mokeys.restaurant.web")
    private var connections: [ObjectIdentifier: NWConnection] = [:]

    init() throws {
        guard let resourceURL = Bundle.main.resourceURL else { throw CocoaError(.fileNoSuchFile) }
        let gameDirectory = resourceURL.appendingPathComponent("Game", isDirectory: true)
        guard FileManager.default.isReadableFile(atPath: gameDirectory.appendingPathComponent("index.html").path) else {
            throw CocoaError(.fileReadNoSuchFile)
        }
        resources = gameDirectory

        let parameters = NWParameters.tcp
        let port = NWEndpoint.Port(rawValue: Self.port)!
        parameters.requiredLocalEndpoint = .hostPort(host: "127.0.0.1", port: port)
        listener = try NWListener(using: parameters)
    }

    func start(ready: @escaping @MainActor () -> Void, failed: @escaping @MainActor (NWError) -> Void) {
        listener.newConnectionHandler = { [weak self] connection in
            guard let self else { return connection.cancel() }
            self.accept(connection)
        }
        listener.stateUpdateHandler = { state in
            switch state {
            case .ready: DispatchQueue.main.async { ready() }
            case .failed(let error), .waiting(let error): DispatchQueue.main.async { failed(error) }
            default: break
            }
        }
        listener.start(queue: queue)
    }

    deinit {
        listener.cancel()
        for connection in connections.values { connection.cancel() }
    }

    private func accept(_ connection: NWConnection) {
        guard connections.count < 32 else { return connection.cancel() }
        let id = ObjectIdentifier(connection)
        connections[id] = connection
        connection.start(queue: queue)
        receive(connection, header: Data())

        queue.asyncAfter(deadline: .now() + 10) { [weak self, weak connection] in
            guard let self, let connection else { return }
            self.finish(connection)
        }
    }

    private func receive(_ connection: NWConnection, header: Data) {
        connection.receive(minimumIncompleteLength: 1, maximumLength: 8_192) { [weak self] data, _, complete, error in
            guard let self else { return connection.cancel() }
            guard error == nil else { return self.finish(connection) }

            var received = header
            if let data { received.append(data) }
            if let end = received.range(of: Data("\r\n\r\n".utf8)), end.lowerBound < 8_192 {
                self.respond(to: received[..<end.lowerBound], on: connection)
            } else if complete || received.count >= 8_192 {
                self.send("400 Bad Request", on: connection)
            } else {
                self.receive(connection, header: received)
            }
        }
    }

    private func respond(to header: Data, on connection: NWConnection) {
        guard let text = String(data: header, encoding: .utf8) else {
            return send("400 Bad Request", on: connection)
        }
        let lines = text.components(separatedBy: "\r\n")
        let request = lines[0].split(separator: " ")
        guard request.count == 3 else { return send("400 Bad Request", on: connection) }
        guard request[0] == "GET" || request[0] == "HEAD" else {
            return send("405 Method Not Allowed", on: connection)
        }
        guard lines.dropFirst().contains(where: { line in
            let entry = line.split(separator: ":", maxSplits: 1)
            return entry.count == 2 && entry[0].lowercased() == "host"
                && entry[1].trimmingCharacters(in: .whitespaces) == Self.authority
        }) else { return send("400 Bad Request", on: connection) }

        let target = request[1].split(separator: "?", maxSplits: 1, omittingEmptySubsequences: false)[0]
        guard let path = target.removingPercentEncoding, path.hasPrefix("/") else {
            return send("400 Bad Request", on: connection)
        }
        let relativePath = path == "/" ? "index.html" : String(path.dropFirst())
        let components = relativePath.split(separator: "/", omittingEmptySubsequences: false)
        guard !components.contains(where: { $0.isEmpty || $0 == "." || $0 == ".." }),
              !relativePath.contains("\\"),
              relativePath.rangeOfCharacter(from: .controlCharacters) == nil else {
            return send("400 Bad Request", on: connection)
        }

        let file = resources.appendingPathComponent(relativePath).resolvingSymlinksInPath()
        let root = resources.resolvingSymlinksInPath().path
        guard file.path.hasPrefix(root + "/"),
              let type = Self.contentTypes[file.pathExtension.lowercased()],
              let content = try? Data(contentsOf: file, options: .mappedIfSafe) else {
            return send("404 Not Found", on: connection)
        }
        send("200 OK", type: type, content: content, headOnly: request[0] == "HEAD", on: connection)
    }

    private func send(
        _ status: String,
        type: String = "text/plain; charset=utf-8",
        content: Data = Data(),
        headOnly: Bool = false,
        on connection: NWConnection
    ) {
        let headers = [
            "HTTP/1.1 \(status)",
            "Content-Type: \(type)",
            "Content-Length: \(content.count)",
            "Connection: close",
            "Cache-Control: no-store",
            "X-Content-Type-Options: nosniff",
            "Cross-Origin-Resource-Policy: same-origin"
        ]
        var response = Data((headers.joined(separator: "\r\n") + "\r\n\r\n").utf8)
        if !headOnly { response.append(content) }
        connection.send(content: response, contentContext: .finalMessage, isComplete: true, completion: .contentProcessed { [weak self] _ in
            self?.finish(connection)
        })
    }

    private func finish(_ connection: NWConnection) {
        if connections.removeValue(forKey: ObjectIdentifier(connection)) != nil { connection.cancel() }
    }
}
