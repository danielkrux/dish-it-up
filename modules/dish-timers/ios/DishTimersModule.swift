import ExpoModulesCore
import Foundation
import SwiftUI

#if canImport(AlarmKit)
import AlarmKit

@available(iOS 26.0, *)
struct DishTimerMetadata: AlarmMetadata {
  var label: String
  var recipeName: String
}
#endif

public final class DishTimersModule: Module {
  private var updatesTask: Task<Void, Never>?

  public func definition() -> ModuleDefinition {
    Name("DishTimers")

    Events("onAlarmsChanged")

    OnStartObserving("onAlarmsChanged") {
      self.startObservingAlarms()
    }

    OnStopObserving("onAlarmsChanged") {
      self.stopObservingAlarms()
    }

    Function("getAvailability") { () -> String in
      self.getAvailability()
    }

    Function("getAuthorizationState") { () -> String in
      self.getAuthorizationState()
    }

    AsyncFunction("requestAuthorization") { (promise: Promise) in
      self.requestAuthorization(promise: promise)
    }

    AsyncFunction("scheduleTimer") {
      (
        id: String,
        durationSeconds: Double,
        title: String,
        recipeName: String,
        postAlertSeconds: Double?,
        promise: Promise
      ) in
      self.scheduleTimer(
        id: id,
        durationSeconds: durationSeconds,
        title: title,
        recipeName: recipeName,
        postAlertSeconds: postAlertSeconds,
        promise: promise
      )
    }

    AsyncFunction("pauseTimer") { (id: String, promise: Promise) in
      self.performAlarmAction(id: id, action: "pause", promise: promise) { uuid in
        #if canImport(AlarmKit)
        if #available(iOS 26.0, *) {
          try AlarmManager.shared.pause(id: uuid)
        }
        #endif
      }
    }

    AsyncFunction("resumeTimer") { (id: String, promise: Promise) in
      self.performAlarmAction(id: id, action: "resume", promise: promise) { uuid in
        #if canImport(AlarmKit)
        if #available(iOS 26.0, *) {
          try AlarmManager.shared.resume(id: uuid)
        }
        #endif
      }
    }

    AsyncFunction("cancelTimer") { (id: String, promise: Promise) in
      self.performAlarmAction(id: id, action: "cancel", promise: promise) { uuid in
        #if canImport(AlarmKit)
        if #available(iOS 26.0, *) {
          try AlarmManager.shared.cancel(id: uuid)
        }
        #endif
      }
    }

    AsyncFunction("stopTimer") { (id: String, promise: Promise) in
      self.performAlarmAction(id: id, action: "stop", promise: promise) { uuid in
        #if canImport(AlarmKit)
        if #available(iOS 26.0, *) {
          try AlarmManager.shared.stop(id: uuid)
        }
        #endif
      }
    }

    AsyncFunction("snoozeTimer") { (id: String, promise: Promise) in
      self.performAlarmAction(id: id, action: "snooze", promise: promise) { uuid in
        #if canImport(AlarmKit)
        if #available(iOS 26.0, *) {
          try AlarmManager.shared.countdown(id: uuid)
        }
        #endif
      }
    }

    AsyncFunction("getAlarms") { (promise: Promise) in
      self.getAlarms(promise: promise)
    }
  }

  private func getAvailability() -> String {
    #if canImport(AlarmKit)
    if #available(iOS 26.0, *) {
      return "available"
    }
    return "unsupportedOS"
    #else
    return "unavailable"
    #endif
  }

  private func getAuthorizationState() -> String {
    #if canImport(AlarmKit)
    if #available(iOS 26.0, *) {
      return mapAuthorizationState(AlarmManager.shared.authorizationState)
    }
    return "unsupportedOS"
    #else
    return "unavailable"
    #endif
  }

  private func requestAuthorization(promise: Promise) {
    #if canImport(AlarmKit)
    guard #available(iOS 26.0, *) else {
      promise.resolve("unsupportedOS")
      return
    }

    Task {
      do {
        let state = try await AlarmManager.shared.requestAuthorization()
        promise.resolve(self.mapAuthorizationState(state))
      } catch {
        promise.reject("AUTH_FAILED", error.localizedDescription)
      }
    }
    #else
    promise.resolve("unavailable")
    #endif
  }

  private func scheduleTimer(
    id: String,
    durationSeconds: Double,
    title: String,
    recipeName: String,
    postAlertSeconds: Double?,
    promise: Promise
  ) {
    guard let uuid = UUID(uuidString: id) else {
      promise.reject("INVALID_ID", "Timer id must be a valid UUID.")
      return
    }

    #if canImport(AlarmKit)
    guard #available(iOS 26.0, *) else {
      promise.reject("UNSUPPORTED_OS", "AlarmKit requires iOS 26 or newer.")
      return
    }

    let preAlert = max(1, durationSeconds)
    let postAlert = max(1, postAlertSeconds ?? 120)
    let trimmedTitle = title.trimmingCharacters(in: .whitespacesAndNewlines)
    let resolvedTitle = trimmedTitle.isEmpty ? "Cooking timer" : trimmedTitle

    let duration = Alarm.CountdownDuration(
      preAlert: preAlert,
      postAlert: postAlert
    )

    let alertTitle = LocalizedStringResource(stringLiteral: resolvedTitle)
    let stopButton = AlarmButton(
      text: "Dismiss",
      textColor: .white,
      systemImageName: "checkmark"
    )
    let secondaryButton = AlarmButton(
      text: "+2 min",
      textColor: .white,
      systemImageName: "plus"
    )
    let alertPresentation = AlarmPresentation.Alert(
      title: alertTitle,
      stopButton: stopButton,
      secondaryButton: secondaryButton,
      secondaryButtonBehavior: .countdown
    )

    let pauseButton = AlarmButton(
      text: "Pause",
      textColor: .white,
      systemImageName: "pause.fill"
    )
    let countdownPresentation = AlarmPresentation.Countdown(
      title: alertTitle,
      pauseButton: pauseButton
    )

    let resumeButton = AlarmButton(
      text: "Resume",
      textColor: .white,
      systemImageName: "play.fill"
    )
    let pausedPresentation = AlarmPresentation.Paused(
      title: alertTitle,
      resumeButton: resumeButton
    )

    let presentation = AlarmPresentation(
      alert: alertPresentation,
      countdown: countdownPresentation,
      paused: pausedPresentation
    )

    let attributes = AlarmAttributes<DishTimerMetadata>(
      presentation: presentation,
      metadata: DishTimerMetadata(label: resolvedTitle, recipeName: recipeName),
      tintColor: Color(red: 56 / 255, green: 112 / 255, blue: 75 / 255)
    )

    let configuration = AlarmManager.AlarmConfiguration<DishTimerMetadata>(
      countdownDuration: duration,
      attributes: attributes,
      sound: .default
    )

    Task {
      do {
        let alarm = try await AlarmManager.shared.schedule(
          id: uuid,
          configuration: configuration
        )
        promise.resolve(self.serializeAlarm(alarm))
      } catch {
        promise.reject("SCHEDULE_FAILED", error.localizedDescription)
      }
    }
    #else
    promise.reject("UNAVAILABLE", "AlarmKit is unavailable in this build.")
    #endif
  }

  private func performAlarmAction(
    id: String,
    action: String,
    promise: Promise,
    operation: @escaping (UUID) throws -> Void
  ) {
    guard let uuid = UUID(uuidString: id) else {
      promise.reject("INVALID_ID", "Timer id must be a valid UUID.")
      return
    }

    #if canImport(AlarmKit)
    guard #available(iOS 26.0, *) else {
      promise.reject("UNSUPPORTED_OS", "AlarmKit requires iOS 26 or newer.")
      return
    }

    do {
      try operation(uuid)
      promise.resolve(nil)
    } catch {
      promise.reject("\(action.uppercased())_FAILED", error.localizedDescription)
    }
    #else
    promise.reject("UNAVAILABLE", "AlarmKit is unavailable in this build.")
    #endif
  }

  private func getAlarms(promise: Promise) {
    #if canImport(AlarmKit)
    guard #available(iOS 26.0, *) else {
      let empty: [[String: Any]] = []
      promise.resolve(empty)
      return
    }

    do {
      let alarms = try AlarmManager.shared.alarms
      promise.resolve(alarms.map { self.serializeAlarm($0) })
    } catch {
      promise.reject("FETCH_FAILED", error.localizedDescription)
    }
    #else
    let empty: [[String: Any]] = []
    promise.resolve(empty)
    #endif
  }

  private func startObservingAlarms() {
    stopObservingAlarms()

    #if canImport(AlarmKit)
    guard #available(iOS 26.0, *) else {
      return
    }

    updatesTask = Task { [weak self] in
      for await alarms in AlarmManager.shared.alarmUpdates {
        guard let self = self, !Task.isCancelled else { break }
        let serialized = alarms.map { self.serializeAlarm($0) }
        self.sendEvent("onAlarmsChanged", ["alarms": serialized])
      }
    }
    #endif
  }

  private func stopObservingAlarms() {
    updatesTask?.cancel()
    updatesTask = nil
  }

  #if canImport(AlarmKit)
  @available(iOS 26.0, *)
  private func mapAuthorizationState(_ state: AlarmManager.AuthorizationState) -> String {
    switch state {
    case .authorized:
      return "authorized"
    case .denied:
      return "denied"
    case .notDetermined:
      return "notDetermined"
    @unknown default:
      return "unavailable"
    }
  }

  @available(iOS 26.0, *)
  private func serializeAlarm(_ alarm: Alarm) -> [String: Any] {
    let stateString: String
    switch alarm.state {
    case .scheduled:
      stateString = "scheduled"
    case .countdown:
      stateString = "countdown"
    case .paused:
      stateString = "paused"
    case .alerting:
      stateString = "alerting"
    @unknown default:
      stateString = "scheduled"
    }

    return [
      "id": alarm.id.uuidString,
      "state": stateString,
      "preAlertSeconds": alarm.countdownDuration?.preAlert ?? NSNull(),
      "postAlertSeconds": alarm.countdownDuration?.postAlert ?? NSNull(),
    ]
  }
  #endif
}
