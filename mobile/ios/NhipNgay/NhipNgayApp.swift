import SwiftUI
import UserNotifications
import Combine

@main
struct NhipNgayApp: App {
    var body: some Scene { WindowGroup { MainScreen() } }
}

struct MainScreen: View {
    private let site = URL(string: "https://nhip-ngay-pms-7427-mobile-v751.vercel.app/")!
    private let tint = Color(red: 18/255, green: 75/255, blue: 73/255)
    @AppStorage("focusEnd") private var end: Double = 0
    @State private var now = Date()
    @State private var note = ""
    private let tick = Timer.publish(every: 1, on: .main, in: .common).autoconnect()
    private var remaining: Int { max(0, Int(ceil(end - now.timeIntervalSince1970))) }
    private var active: Bool { end > now.timeIntervalSince1970 }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                Image(systemName: "checkmark.seal.fill").font(.system(size: 48)).foregroundStyle(tint)
                    .accessibilityHidden(true)
                Text("Nhịp Ngày").font(.largeTitle.bold()).foregroundStyle(tint)
                Text("Quản lý thời gian · Cá nhân và doanh nghiệp").foregroundStyle(.secondary)
                Link(destination: site) {
                    Label("Mở Nhịp Ngày", systemImage: "arrow.up.right.square")
                        .frame(maxWidth: .infinity).padding(.vertical, 11)
                }
                .buttonStyle(.borderedProminent).tint(tint)
                Text("Lịch, công việc, đăng nhập và đồng bộ mở trong trình duyệt bảo mật của thiết bị.")
                    .font(.subheadline).foregroundStyle(.secondary)
                Divider()
                Text("Tập trung").font(.title2.bold()).foregroundStyle(tint)
                Text("Hẹn giờ riêng trên iPhone/iPad, không gửi dữ liệu cho công ty.")
                    .font(.subheadline).foregroundStyle(.secondary)
                VStack(spacing: 10) {
                    Text(end == 0 ? "25:00" : String(format: "%02d:%02d", remaining / 60, remaining % 60))
                        .font(.system(size: 52, weight: .semibold, design: .monospaced))
                        .foregroundStyle(tint).accessibilityLabel("Thời gian tập trung còn lại")
                    Text(end == 0 ? "Sẵn sàng tập trung" : active ? "Đang tập trung" : "Phiên đã kết thúc. Hãy nghỉ một chút.")
                        .foregroundStyle(.secondary)
                    Button("Tập trung 25 phút") { start(25) }.buttonStyle(.borderedProminent).tint(tint).disabled(active)
                    Button("Tập trung 50 phút") { start(50) }.buttonStyle(.bordered).tint(tint).disabled(active)
                    Button("Dừng phiên", role: .cancel) { stop() }.buttonStyle(.bordered).disabled(end == 0)
                }.frame(maxWidth: .infinity).padding(16)
                    .background(.regularMaterial, in: RoundedRectangle(cornerRadius: 18))
                if !note.isEmpty { Text(note).font(.footnote).foregroundStyle(.secondary) }
                Text("Thông báo kết thúc là thông báo cục bộ, không đồng bộ ca khi ứng dụng đóng.")
                    .font(.footnote).foregroundStyle(.secondary)
                Text("Phiên bản thử nghiệm 7.5.1").font(.caption).foregroundStyle(.secondary)
            }.padding(24)
        }
        .background(Color(red: 0.96, green: 0.97, blue: 0.96))
        .onReceive(tick) { now = $0 }
    }
    private func start(_ minutes: Int) {
        guard !active else { return }
        now = Date()
        let deadline = now.timeIntervalSince1970 + Double(minutes * 60)
        end = deadline
        let center = UNUserNotificationCenter.current()
        center.removePendingNotificationRequests(withIdentifiers: ["focus-finish"])
        Task { @MainActor in
            do {
                let approved = try await center.requestAuthorization(options: [.alert, .sound])
                guard end == deadline else { return }
                guard approved else { note = "Bạn đã tắt thông báo. Đồng hồ vẫn hoạt động."; return }
                let content = UNMutableNotificationContent()
                content.title = "Đã xong phiên tập trung"
                content.body = "Hãy nghỉ ngơi và tiếp tục theo nhịp của bạn."
                content.sound = .default
                let delay = deadline - Date().timeIntervalSince1970
                guard delay > 0 else { return }
                let trigger = UNTimeIntervalNotificationTrigger(timeInterval: delay, repeats: false)
                try await center.add(UNNotificationRequest(identifier: "focus-finish", content: content, trigger: trigger))
                note = "Đã đặt nhắc kết thúc trên thiết bị."
            } catch { note = "Chưa đặt được thông báo. Bạn vẫn có thể dùng đồng hồ." }
        }
    }
    private func stop() {
        end = 0; note = ""
        UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers: ["focus-finish"])
        UNUserNotificationCenter.current().removeDeliveredNotifications(withIdentifiers: ["focus-finish"])
    }
}
