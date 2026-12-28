Pod::Spec.new do |s|
  s.name           = 'DishTimers'
  s.version        = '0.1.0'
  s.summary        = 'Apple AlarmKit bridge for Dish It Up cooking timers'
  s.description    = 'Local Expo module wrapping Apple AlarmKit (iOS 26+) for reliable cooking timers that ring through Silent Mode and Focus.'
  s.license        = 'MIT'
  s.author         = 'Dish It Up'
  s.homepage       = 'https://dishitup.app'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { :git => '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.weak_frameworks = ['AlarmKit']

  s.source_files = "**/*.{h,m,swift}"
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }
end
