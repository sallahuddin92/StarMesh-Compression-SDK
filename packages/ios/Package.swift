// swift-tools-version: 5.10
import PackageDescription

let package = Package(
    name: "StarMeshSDK",
    platforms: [
        .iOS(.v15),
        .macOS(.v12)
    ],
    products: [
        .library(name: "StarMeshSDK", targets: ["StarMeshSDK"])
    ],
    targets: [
        .target(name: "StarMeshSDK"),
        .testTarget(name: "StarMeshSDKTests", dependencies: ["StarMeshSDK"])
    ]
)
