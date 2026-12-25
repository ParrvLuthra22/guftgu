Pod::Spec.new do |s|
  s.name           = 'GuftguAudio'
  s.version        = '1.0.0'
  s.summary        = 'Lets the phone vibrate while the microphone is open'
  s.description    = 'A tiny local module for Guftgu. See GuftguAudioModule.swift.'
  s.author         = ''
  s.homepage       = 'https://github.com/ParrvLuthra22/guftgu'
  s.license        = 'MIT'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.source_files = "**/*.{h,m,swift}"
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }
end
