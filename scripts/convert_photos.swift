import Foundation
import ImageIO
import UniformTypeIdentifiers

struct SourceItem: Codable {
    let path: String
    let relPath: String
    let ext: String
    let fileSize: Int64
    let isVideo: Bool
    let width: Int?
    let height: Int?
    let dateTimeOriginal: String?
    let fileModDate: String?
    let latitude: Double?
    let longitude: Double?
    let altitude: Double?
    let make: String?
    let model: String?
}

struct ScanReport: Codable {
    let root: String
    let totalMedia: Int
    let otherFiles: [String]
    let items: [SourceItem]
}

struct ConvertedMeta: Codable {
    let id: String
    let relPath: String
    let fullUrl: String
    let thumbUrl: String
    let width: Int
    let height: Int
    let aspectRatio: Double
    let dateTimeOriginal: String?
    let latitude: Double?
    let longitude: Double?
    let altitude: Double?
    let make: String?
    let model: String?
}

func renderJPEG(from src: CGImageSource, maxPixel: Int, quality: Double, to outURL: URL) -> (Int, Int)? {
    let options: [CFString: Any] = [
        kCGImageSourceCreateThumbnailFromImageAlways: true,
        kCGImageSourceCreateThumbnailWithTransform: true,
        kCGImageSourceThumbnailMaxPixelSize: maxPixel,
        kCGImageSourceShouldCacheImmediately: false
    ]
    guard let cgImg = CGImageSourceCreateThumbnailAtIndex(src, 0, options as CFDictionary) else {
        return nil
    }
    guard let dest = CGImageDestinationCreateWithURL(outURL as CFURL, UTType.jpeg.identifier as CFString, 1, nil) else {
        return nil
    }
    let props: [CFString: Any] = [
        kCGImageDestinationLossyCompressionQuality: quality
    ]
    CGImageDestinationAddImage(dest, cgImg, props as CFDictionary)
    guard CGImageDestinationFinalize(dest) else {
        return nil
    }
    return (cgImg.width, cgImg.height)
}

let args = CommandLine.arguments
guard args.count >= 4 else {
    fputs("Usage: convert_photos <scan.json> <output_public_photos_dir> <manifest_out.json>\n", stderr)
    exit(1)
}

let scanPath = args[1]
let photosOutDir = URL(fileURLWithPath: args[2])
let manifestOutPath = args[3]

let fullDir = photosOutDir.appendingPathComponent("full")
let thumbDir = photosOutDir.appendingPathComponent("thumb")
try FileManager.default.createDirectory(at: fullDir, withIntermediateDirectories: true)
try FileManager.default.createDirectory(at: thumbDir, withIntermediateDirectories: true)

let scanData = try Data(contentsOf: URL(fileURLWithPath: scanPath))
let report = try JSONDecoder().decode(ScanReport.self, from: scanData)
let items = report.items.filter { !$0.isVideo }

var results = Array<ConvertedMeta?>(repeating: nil, count: items.count)
let lock = NSLock()
var failed: [String] = []

DispatchQueue.concurrentPerform(iterations: items.count) { idx in
    let item = items[idx]
    let srcURL = URL(fileURLWithPath: item.path)
    let stem = srcURL.deletingPathExtension().lastPathComponent.lowercased()
    let id = stem
    let fullFile = fullDir.appendingPathComponent("\(id).jpg")
    let thumbFile = thumbDir.appendingPathComponent("\(id).jpg")

    guard let src = CGImageSourceCreateWithURL(srcURL as CFURL, nil),
          let fullDim = renderJPEG(from: src, maxPixel: 2048, quality: 0.84, to: fullFile),
          renderJPEG(from: src, maxPixel: 680, quality: 0.78, to: thumbFile) != nil else {
        lock.lock()
        failed.append(item.relPath)
        lock.unlock()
        return
    }

    let w = fullDim.0
    let h = fullDim.1
    let meta = ConvertedMeta(
        id: id,
        relPath: item.relPath,
        fullUrl: "photos/full/\(id).jpg",
        thumbUrl: "photos/thumb/\(id).jpg",
        width: w,
        height: h,
        aspectRatio: Double(w) / Double(max(1, h)),
        dateTimeOriginal: item.dateTimeOriginal,
        latitude: item.latitude,
        longitude: item.longitude,
        altitude: item.altitude,
        make: item.make,
        model: item.model
    )
    lock.lock()
    results[idx] = meta
    lock.unlock()
}

let ok = results.compactMap { $0 }
let encoder = JSONEncoder()
encoder.outputFormatting = [.prettyPrinted, .sortedKeys]
let outData = try encoder.encode(ok)
try outData.write(to: URL(fileURLWithPath: manifestOutPath))
print("Converted \(ok.count)/\(items.count) photos. Failed: \(failed.count)")
if !failed.isEmpty {
    fputs("Failed files: \(failed.joined(separator: ", "))\n", stderr)
    exit(2)
}
