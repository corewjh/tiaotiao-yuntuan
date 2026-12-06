declare const __RELEASE_BUILD__: boolean | undefined;
export const RELEASE_BUILD = typeof __RELEASE_BUILD__ === "boolean" && __RELEASE_BUILD__;

/** 提审/正式构建（build:release）编译期强制关闭全部测试开关；日常构建仅 develop/trial/devtools 显示。 */
export function showsDevTools(envVersion: string | undefined, devKeyboard: boolean, releaseBuild = RELEASE_BUILD) {
  if (releaseBuild) return false;
  return envVersion === "develop" || envVersion === "trial" || devKeyboard;
}
