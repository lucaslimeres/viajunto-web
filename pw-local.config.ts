import base from "/home/user/viajunto-web/playwright.config";
export default { ...base, testDir: "/home/user/viajunto-web/e2e", use: { ...base.use, launchOptions: { executablePath: "/opt/pw-browsers/chromium" } } };
