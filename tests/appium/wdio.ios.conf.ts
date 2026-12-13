// Requiere macOS con Xcode, el simulador iOS 17.4 y el driver XCUITest de Appium.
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
      platformName: 'iOS',
      'appium:deviceName': 'iPhone 15',
      'appium:platformVersion': '17.4',
      'appium:automationName': 'XCUITest',
      'appium:bundleId': 'cl.ipss.moviles.evu3.taskmaster',
      'appium:autoAcceptAlerts': true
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
