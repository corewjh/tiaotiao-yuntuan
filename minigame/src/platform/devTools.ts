/** 开发版和体验版都显示「全部解锁」；正式版（release）不显示。 */
export function showsDevTools(envVersion: string | undefined, devKeyboard: boolean) {
  return envVersion === "develop" || envVersion === "trial" || devKeyboard;
}
