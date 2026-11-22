// M3.2b: shape of the effect modules that ship inside the side packages (subpkg_side1/fx.js, subpkg_side2/fx.js).
// The main package only imports these types; the code itself is loaded with require() after the package loads.
export interface Side2Fx {
  readonly textures: number;
}
export interface Side1Fx {
  readonly textures: number;
}
export interface SideFxModule<T> { create(images: readonly HTMLImageElement[]): T }
