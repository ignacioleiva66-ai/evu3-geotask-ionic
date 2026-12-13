export const config = {
  runner: 'local',
  autoCompileOpts: {
    tsNodeOpts: { project: './tests/appium/tsconfig.json' }
  },
  hostname: '127.0.0.1',
  port: 4723,
  path: '/',
  specs: ['./task-peripherals.e2e.spec.ts'],
  maxInstances: 1,
  capabilities: [
    {
      platformName: 'Android',
      'appium:deviceName': process.env['ANDROID_AVD_NAME'] ?? 'Pixel_7_API_34_Android14',
      'appium:platformVersion': process.env['ANDROID_PLATFORM_VERSION'] ?? '14',
      'appium:automationName': 'UiAutomator2',
      'appium:appPackage': 'cl.ipss.moviles.evu3.taskmaster',
      'appium:appActivity': '.MainActivity',
      'appium:autoGrantPermissions': true,
      'appium:chromedriverAutodownload': true,
      'appium:newCommandTimeout': 120
    }
  ],
  logLevel: 'info',
  framework: 'mocha',
  reporters: ['spec'],
  mochaOpts: {
    ui: 'bdd',
    timeout: 90000
  }
};
