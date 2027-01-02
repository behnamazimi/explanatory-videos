// Globals shared by assets/stage.html, the style scripts and custom scenes.
interface Window {
  NVSTYLE: any;
  SCENES: Record<string, any>;
  start: (...args: any[]) => any;
  seek: (t: number) => any;
  cutOff: () => string[];
}
