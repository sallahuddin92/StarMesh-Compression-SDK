import XCTest
@testable import StarMeshSDK

final class StarMeshSDKTests: XCTestCase {
    func testStagedSdkThrows() {
        XCTAssertThrowsError(try StarMeshReader.readSmFile("example.sm"))
    }
}
