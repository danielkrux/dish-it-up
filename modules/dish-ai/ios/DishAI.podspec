Pod::Spec.new do |s|
  s.name           = 'DishAI'
  s.version        = '0.1.0'
  s.summary        = 'On-device Apple Foundation Models bridge for Dish It Up'
  s.description    = 'Local Expo module wrapping Apple FoundationModels for structured recipe parsing, metadata enrichment, and cook mode ingredient highlighting.'
  s.license        = 'MIT'
  s.author         = 'Dish It Up'
  s.homepage       = 'https://dishitup.app'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { :git => '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.weak_frameworks = ['FoundationModels']

  s.source_files = "**/*.{h,m,swift}"
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }
end
