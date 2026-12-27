import SwiftUI
import Capacitor

@main
struct CapacitorApp: App {
    @UIApplicationDelegateAdaptor(AppDelegate.self) var appDelegate

    var body: some Scene {
        WindowGroup {
            CapacitorView()
                .ignoresSafeArea()
                .overlay { SplashView() }
                .onOpenURL { url in
                    SceneDelegateProxy.shared.handle(openURL: url)
                }
                .onContinueUserActivity(NSUserActivityTypeBrowsingWeb) { activity in
                    SceneDelegateProxy.shared.handle(userActivity: activity)
                }
        }
    }
}

// iOS 의 시작 화면은 앱이 빨리 켜지면 거의 보이지 않는다. 같은 그림을 잠깐 더 보여 준 뒤 서서히 걷는다
struct SplashView: View {
    @State private var shown = true

    var body: some View {
        ZStack {
            if shown {
                Color(red: 36 / 255, green: 26 / 255, blue: 71 / 255)
                    .overlay { Image("Splash").resizable().scaledToFill() }
                    .clipped()
                    .ignoresSafeArea()
                    .transition(.opacity)
                    .accessibilityHidden(true)
            }
        }
        .task {
            try? await Task.sleep(nanoseconds: 1_600_000_000)
            withAnimation(.easeOut(duration: 0.45)) { shown = false }
        }
    }
}
