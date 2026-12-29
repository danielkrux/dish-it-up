import ExpoModulesCore
import Foundation
import SwiftUI
import UIKit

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

    View(DishDurationPickerView.self) {
      Prop("durationSeconds") { (view: DishDurationPickerView, seconds: Int) in
        view.setDurationSeconds(seconds)
      }

      Prop("enabled") { (view: DishDurationPickerView, enabled: Bool) in
        view.setEnabled(enabled)
      }

      Prop("colorScheme") { (view: DishDurationPickerView, scheme: String) in
        view.setColorScheme(scheme)
      }

      Prop("textColor") { (view: DishDurationPickerView, hex: String?) in
        view.setTextColor(hex)
      }

      Events("onDurationChange")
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

final class DishDurationPickerView: ExpoView,
  UIPickerViewDataSource,
  UIPickerViewDelegate,
  UIPickerViewAccessibilityDelegate
{
  let onDurationChange = EventDispatcher()

  private let pickerView = UIPickerView()
  private let unitLabels: [UILabel] = [UILabel(), UILabel(), UILabel()]
  private let rowCounts = [24, 60, 60]
  private let digitLabelTag = 1001
  private let rowHeight: CGFloat = 34
  private let componentGap: CGFloat = 5
  private let maxTotalSeconds = 23 * 3600 + 59 * 60 + 59

  private var currentHours = 0
  private var currentMinutes = 0
  private var currentSeconds = 0
  private var hasAppliedInitialDuration = false
  private var resolvedTextColor: UIColor = .label
  private var lastLayoutWidth: CGFloat = 0

  public required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    clipsToBounds = true

    pickerView.dataSource = self
    pickerView.delegate = self
    addSubview(pickerView)

    let defaultTexts = ["hours", "min", "sec"]
    for (index, label) in unitLabels.enumerated() {
      label.text = defaultTexts[index]
      label.font = .systemFont(ofSize: 17, weight: .semibold)
      label.textColor = resolvedTextColor
      label.textAlignment = .left
      label.adjustsFontSizeToFitWidth = true
      label.minimumScaleFactor = 0.85
      label.isUserInteractionEnabled = false
      label.isAccessibilityElement = false
      addSubview(label)
    }
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    pickerView.frame = bounds

    let width = bounds.width
    guard width > 0 else { return }

    if abs(width - lastLayoutWidth) > 0.5 {
      lastLayoutWidth = width
      pickerView.reloadAllComponents()
      restoreSelectedRows(animated: false)
    }

    let cw = componentWidth(for: width)
    let x1 = bounds.midX - cw / 2
    let x0 = x1 - cw - componentGap
    let x2 = x1 + cw + componentGap
    let origins = [x0, x1, x2]

    for index in 0..<3 {
      let dw = digitWidth(forComponent: index, componentWidth: cw)
      let labelX = origins[index] + dw + 6
      let labelW = max(24, cw - dw - 6)
      unitLabels[index].frame = CGRect(
        x: labelX,
        y: bounds.midY - rowHeight / 2,
        width: labelW,
        height: rowHeight
      )
    }
  }

  func setDurationSeconds(_ totalSeconds: Int) {
    let clamped = max(0, min(maxTotalSeconds, totalSeconds))
    let hours = clamped / 3600
    let minutes = (clamped % 3600) / 60
    let seconds = clamped % 60

    let animated = hasAppliedInitialDuration
    currentHours = hours
    currentMinutes = minutes
    currentSeconds = seconds
    restoreSelectedRows(animated: animated)
    updateHourLabel()
    hasAppliedInitialDuration = true
  }

  func setEnabled(_ enabled: Bool) {
    pickerView.isUserInteractionEnabled = enabled
    alpha = enabled ? 1.0 : 0.5
  }

  func setColorScheme(_ scheme: String) {
    switch scheme {
    case "dark":
      overrideUserInterfaceStyle = .dark
    case "light":
      overrideUserInterfaceStyle = .light
    default:
      overrideUserInterfaceStyle = .unspecified
    }
  }

  func setTextColor(_ hex: String?) {
    let nextColor = Self.parseHexColor(hex) ?? .label
    guard nextColor != resolvedTextColor else { return }
    resolvedTextColor = nextColor
    for label in unitLabels {
      label.textColor = resolvedTextColor
    }
    pickerView.reloadAllComponents()
    restoreSelectedRows(animated: false)
  }

  // MARK: - UIPickerViewDataSource

  func numberOfComponents(in pickerView: UIPickerView) -> Int {
    return 3
  }

  func pickerView(_ pickerView: UIPickerView, numberOfRowsInComponent component: Int) -> Int {
    return rowCounts[component]
  }

  // MARK: - UIPickerViewDelegate

  func pickerView(_ pickerView: UIPickerView, widthForComponent component: Int) -> CGFloat {
    return componentWidth(for: bounds.width)
  }

  func pickerView(_ pickerView: UIPickerView, rowHeightForComponent component: Int) -> CGFloat {
    return rowHeight
  }

  func pickerView(
    _ pickerView: UIPickerView,
    viewForRow row: Int,
    forComponent component: Int,
    reusing view: UIView?
  ) -> UIView {
    let cw = componentWidth(for: bounds.width)
    let dw = digitWidth(forComponent: component, componentWidth: cw)

    let container: UIView
    let numberLabel: UILabel

    if let reused = view, let existingLabel = reused.viewWithTag(digitLabelTag) as? UILabel {
      container = reused
      numberLabel = existingLabel
    } else {
      container = UIView(frame: CGRect(x: 0, y: 0, width: cw, height: rowHeight))
      let label = UILabel()
      label.tag = digitLabelTag
      label.font = .monospacedDigitSystemFont(ofSize: 23, weight: .regular)
      label.textAlignment = .right
      container.addSubview(label)
      numberLabel = label
    }

    container.frame = CGRect(x: 0, y: 0, width: cw, height: rowHeight)
    numberLabel.frame = CGRect(x: 0, y: 0, width: dw, height: rowHeight)
    numberLabel.textColor = resolvedTextColor
    numberLabel.text = "\(row)"

    return container
  }

  func pickerView(_ pickerView: UIPickerView, didSelectRow row: Int, inComponent component: Int) {
    currentHours = pickerView.selectedRow(inComponent: 0)
    currentMinutes = pickerView.selectedRow(inComponent: 1)
    currentSeconds = pickerView.selectedRow(inComponent: 2)
    updateHourLabel()

    let totalSeconds = currentHours * 3600 + currentMinutes * 60 + currentSeconds
    onDurationChange(["durationSeconds": totalSeconds])
  }

  // MARK: - UIPickerViewAccessibilityDelegate

  func pickerView(
    _ pickerView: UIPickerView,
    accessibilityLabelForComponent component: Int
  ) -> String? {
    switch component {
    case 0: return "Hours"
    case 1: return "Minutes"
    case 2: return "Seconds"
    default: return nil
    }
  }

  // MARK: - Helpers

  private func componentWidth(for totalWidth: CGFloat) -> CGFloat {
    return max(88, floor((totalWidth - 24) / 3))
  }

  private func digitWidth(forComponent component: Int, componentWidth: CGFloat) -> CGFloat {
    let ratio: CGFloat = component == 0 ? 0.36 : 0.42
    return floor(componentWidth * ratio)
  }

  private func restoreSelectedRows(animated: Bool) {
    let targets = [currentHours, currentMinutes, currentSeconds]
    for (component, target) in targets.enumerated() {
      if pickerView.selectedRow(inComponent: component) != target {
        pickerView.selectRow(target, inComponent: component, animated: animated)
      }
    }
  }

  private func updateHourLabel() {
    unitLabels[0].text = currentHours == 1 ? "hour" : "hours"
  }

  private static func parseHexColor(_ rawHex: String?) -> UIColor? {
    guard let rawHex else { return nil }
    let trimmed = rawHex.trimmingCharacters(in: .whitespacesAndNewlines)
    guard trimmed.hasPrefix("#") else { return nil }

    let hex = String(trimmed.dropFirst())
    var value: UInt64 = 0
    guard Scanner(string: hex).scanHexInt64(&value) else { return nil }

    let r, g, b, a: CGFloat
    switch hex.count {
    case 6:
      r = CGFloat((value >> 16) & 0xFF) / 255.0
      g = CGFloat((value >> 8) & 0xFF) / 255.0
      b = CGFloat(value & 0xFF) / 255.0
      a = 1.0
    case 8:
      r = CGFloat((value >> 24) & 0xFF) / 255.0
      g = CGFloat((value >> 16) & 0xFF) / 255.0
      b = CGFloat((value >> 8) & 0xFF) / 255.0
      a = CGFloat(value & 0xFF) / 255.0
    default:
      return nil
    }
    return UIColor(red: r, green: g, blue: b, alpha: a)
  }
}
